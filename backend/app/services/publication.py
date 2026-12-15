"""Shared draft, approval, live publication and revision history for existing models."""
from datetime import date, datetime, timezone
import time
from fastapi import HTTPException
from sqlalchemy import select
from app.models.banking import AppSetting, Product, Fee, PublicationRevision, Document, DocumentVersion
from app.services.local import audit, write_lock


def setting(db,key):
    row=db.get(AppSetting,key)
    return dict(row.value) if row else {}


def put_setting(db,key,value):
    row=db.get(AppSetting,key)
    if not row:row=AppSetting(key=key);db.add(row)
    row.value=value


def model_values(row):
    if isinstance(row,Product):return dict(name=row.name,category=row.category,description=row.description,**row.terms)
    return dict(service=row.service,category=row.category,fee=row.fee,notes=row.notes)


def state_for(db,kind,row):
    state=setting(db,f'publication:{kind}:{row.id}')
    if not state:
        state={'revision':0,'status':'published' if row.published else 'draft','draft':model_values(row),
               'live':model_values(row) if row.published else None,'created_by':None,'updated_at':row.created_at,
               'published_at':None,'reviewed_by':None}
    return state


def serialize_catalog(db,kind,row,admin=False):
    state=state_for(db,kind,row)
    values=state['draft'] if admin else state.get('live') or model_values(row)
    values=dict(values)
    if not admin:values.pop('source_note',None)
    return {**values,'id':row.id,'published':bool(row.published),'revision':state['revision'],'status':state['status'] if admin else 'published',
            'created_at':row.created_at,'updated_at':state.get('updated_at'), 'published_at':state.get('published_at'),
            'educational_example':row.id.startswith('educational-'),
            **({'reviewed_by':state.get('reviewed_by'),'created_by':state.get('created_by')} if admin else {})}


def current_public(db,kind,row):
    if not row.published:return False
    live=state_for(db,kind,row).get('live') or {}
    today=datetime.now(timezone.utc).date().isoformat()
    return (not live.get('effective_date') or live['effective_date']<=today) and (not live.get('expiry_date') or live['expiry_date']>=today)


def public_catalog(db,kind,q='',category=''):
    model=Product if kind=='product' else Fee
    rows=[serialize_catalog(db,kind,row) for row in db.scalars(select(model).where(model.published.is_(True))) if current_public(db,kind,row)]
    if category:rows=[row for row in rows if row['category']==category]
    if q:
        if len(q)>200:raise HTTPException(422,'Search is too long.')
        query=q.casefold();rows=[row for row in rows if query in ' '.join(str(row.get(key,'')) for key in ('name','service','category','description','notes','fee')).casefold()]
    return rows


def snapshot(db,kind,row,state,actor):
    db.add(PublicationRevision(entity_type=kind,entity_id=row.id,revision=state['revision'],status=state['status'],payload=dict(state),actor_id=actor))


def save_catalog(db,identity,kind,payload,item_id=None):
    write_lock(db,identity,admin=True)
    model=Product if kind=='product' else Fee
    values=payload.model_dump(mode='json',exclude={'expected_revision','published'})
    if values.get('expiry_date') and values.get('effective_date') and values['expiry_date']<values['effective_date']:
        raise HTTPException(422,'Expiry must not precede the effective date.')
    if kind=='fee':
        if values['charge_type']=='fixed' and values.get('amount') is None:raise HTTPException(422,'A fixed fee requires an amount.')
        if values['charge_type']=='percentage' and values.get('percentage') is None:raise HTTPException(422,'A percentage fee requires a percentage.')
        if values['charge_type']=='fixed':values['fee']=f"{values['currency']} {values['amount']}"
        elif values['charge_type']=='percentage':values['fee']=str(values['percentage'])+'%'
    row=db.get(model,item_id) if item_id else model()
    if row is None:raise HTTPException(404,'Catalog record not found.')
    if not item_id:
        if kind=='product':row.name=values['name'];row.category=values['category'];row.description=values['description'];row.terms={}
        else:row.service=values['service'];row.category=values['category'];row.fee=values['fee'];row.notes=values['notes']
        row.published=False;db.add(row);db.flush()
    state=state_for(db,kind,row)
    if payload.expected_revision!=state['revision']:raise HTTPException(409,'Catalog record changed. Reload before editing.')
    duplicates=db.scalars(select(model).where(model.category==values['category'],model.id!=row.id)).all()
    label='name' if kind=='product' else 'service'
    if any(getattr(other,label).strip().casefold()==values[label].strip().casefold() for other in duplicates):
        raise HTTPException(409,'A record with this name/category already exists. Edit it rather than duplicating it.')
    state.update(revision=state['revision']+1,status='draft',draft=values,updated_at=int(time.time()),last_editor=identity.user_id,reviewed_by=None)
    if not state.get('created_by'):state['created_by']=identity.user_id
    put_setting(db,f'publication:{kind}:{row.id}',state);snapshot(db,kind,row,state,identity.user_id)
    audit(db,identity.user_id,'catalog_draft_saved',row.id,kind=kind,revision=state['revision']);db.commit()
    return serialize_catalog(db,kind,row,admin=True)


def catalog_action(db,identity,kind,item_id,payload):
    write_lock(db,identity,admin=True);model=Product if kind=='product' else Fee;row=db.get(model,item_id)
    if not row:raise HTTPException(404,'Catalog record not found.')
    state=state_for(db,kind,row)
    if payload.expected_revision!=state['revision']:raise HTTPException(409,'Catalog record changed. Reload before acting.')
    previous=state['status'];action=payload.action
    if action=='approve':
        if state['status'] not in ('draft','unpublished'):raise HTTPException(409,'Save a draft before approval.')
        if kind=='product':
            for document_id in state['draft'].get('related_document_ids',[]):
                document=db.get(Document,document_id)
                version=db.scalar(select(DocumentVersion).where(DocumentVersion.document_id==document_id,DocumentVersion.status=='published'))
                if not document or document.classification!='PUBLIC' or document.archived or document.deleted_at or not version:raise HTTPException(422,'Supporting documents must be published PUBLIC documents.')
        state['status']='approved';state['reviewed_by']=identity.user_id
    elif action=='publish':
        if state['status']!='approved':raise HTTPException(409,'Approve the current draft before publishing.')
        values=state['draft']
        if values.get('expiry_date') and values['expiry_date']<datetime.now(timezone.utc).date().isoformat():raise HTTPException(422,'An expired record cannot be published.')
        if kind=='product':
            row.name=values['name'];row.description=values['description'];row.category=values['category']
            row.terms={key:value for key,value in values.items() if key not in ('name','description','category')}
        else:
            row.service=values['service'];row.category=values['category'];row.fee=values['fee'];row.notes=values['notes']
        row.published=True;state.update(status='published',live=dict(values),published_at=int(time.time()))
    else:
        row.published=False;state['status']='archived' if action=='archive' else 'unpublished'
    state['revision']+=1;state['updated_at']=int(time.time());state['last_editor']=identity.user_id
    put_setting(db,f'publication:{kind}:{row.id}',state);snapshot(db,kind,row,state,identity.user_id)
    audit(db,identity.user_id,'catalog_'+action,row.id,kind=kind,previous_status=previous,status=state['status'],notes=payload.notes)
    if action=='publish':
        from app.services.notifications import emit
        emit(db,kind,('Product published: ' if kind=='product' else 'Fee update published: ')+(row.name if kind=='product' else row.service),source_id=row.id)
    db.commit();return serialize_catalog(db,kind,row,admin=True)


def history(db,kind,item_id):
    return {'items':[dict(id=r.id,revision=r.revision,status=r.status,payload=r.payload,actor_id=r.actor_id,created_at=r.created_at)
                     for r in db.scalars(select(PublicationRevision).where(PublicationRevision.entity_type==kind,PublicationRevision.entity_id==item_id).order_by(PublicationRevision.revision.desc()))]}
