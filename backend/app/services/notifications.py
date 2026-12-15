"""Real event notifications using existing owner-scoped storage, no fabricated seed."""
from sqlalchemy import select
from app.models.banking import Notification, User, AppSetting, Product, Fee, PublicContent, DocumentVersion

def emit(db, category, message, *, source_id='', roles=('customer','staff','admin'), owner_id=None):
    query=select(User).where(User.active.is_(True),User.role.in_(roles))
    if owner_id:query=query.where(User.id==owner_id)
    for user in db.scalars(query):
        row=Notification(owner_id=user.id,message=message);db.add(row);db.flush()
        db.add(AppSetting(key='notification:'+row.id,value={'category':category,'source_id':source_id,'roles':list(roles)}))

def visible(db, identity, row):
    metadata=db.get(AppSetting,'notification:'+row.id)
    values=metadata.value if metadata else {'category':'account','source_id':''}
    if identity.role not in values.get('roles',['customer','staff','admin']):return None
    category=values['category'];source=values.get('source_id','')
    if category in ('product','fee'):
        from app.services.publication import current_public
        record=db.get(Product if category=='product' else Fee,source)
        if not record or not current_public(db,category,record):return None
    elif category=='announcement':
        from app.api.content import serialize
        record=db.get(PublicContent,source)
        if not record or not record.published or serialize(record,db)['archived']:return None
    elif category=='document':
        from app.services.local import can_read_version
        record=db.get(DocumentVersion,source)
        if not record or not can_read_version(db,identity,record,published_only=True):return None
    return dict(id=row.id,message=row.message,read_at=row.read_at,created_at=row.created_at,category=category,
                url='/products/'+source if category=='product' else '/fees' if category=='fee' else '/announcements' if category=='announcement' else '/chat' if category=='document' else '/support' if category=='support' else '/contact' if category=='contact' else '/profile')
