"""Administrator-approved public information and private AI review."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, StrictBool
from typing import Literal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.auth import Input
from app.core.security import require_admin, require_staff
from app.database.connection import get_db
from app.models.banking import AIQuestion, AppSetting, PublicContent, PublicationRevision, SupportEnquiry, User
from app.services.publication import history
from app.services.local import audit, public_user, write_lock
router=APIRouter(prefix='/api',tags=['public information and review'])

def serialize(row, db):
    metadata = db.get(AppSetting, 'content-category:' + row.id)
    return {**{key:getattr(row,key) for key in ('id','slug','kind','title','body','published','revision')},
            'category': metadata.value.get('category', 'General') if metadata else 'General',
            'archived':bool(metadata and metadata.value.get('archived',False))}

def save_category(db, row, category, archived=False):
    # Reuse the existing namespaced metadata store; no schema upgrade required.
    key = 'content-category:' + row.id
    metadata = db.get(AppSetting, key)
    if metadata is None:
        metadata = AppSetting(key=key); db.add(metadata)
    metadata.value = {'category': category.strip() or 'General','archived':archived}

def record_revision(db,row,identity):
    payload=serialize(row,db)
    db.add(PublicationRevision(entity_type='content',entity_id=row.id,revision=row.revision,
                              status='archived' if payload['archived'] else 'published' if row.published else 'draft',
                              payload=payload,actor_id=identity.user_id))

@router.get('/public/content')
def published_content(db:Session=Depends(get_db)):
    return {'items':[item for row in db.scalars(select(PublicContent).where(PublicContent.published.is_(True)).order_by(PublicContent.created_at)) if not (item:=serialize(row,db))['archived']]}

@router.get('/admin/content')
def content_list(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[serialize(row, db) for row in db.scalars(select(PublicContent).order_by(PublicContent.created_at))]}

class ContentInput(Input):
    slug:str=Field(min_length=1,max_length=100,pattern='^[a-z0-9][a-z0-9-]*$')
    kind:Literal['page','faq','announcement','contact']
    title:str=Field(min_length=1,max_length=200)
    body:str=Field(min_length=1,max_length=20000)
    published:StrictBool=False
    category:str=Field(default='General',max_length=80)
    archived:StrictBool=False
    expected_revision:int=Field(default=0,ge=0)

@router.post('/admin/content',status_code=201)
def add_content(payload:ContentInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True)
    if db.scalar(select(PublicContent).where(PublicContent.slug==payload.slug)):raise HTTPException(409,'This content slug already exists.')
    if payload.published and payload.archived:raise HTTPException(422,'Archived content cannot be published.')
    row=PublicContent(**payload.model_dump(exclude={'expected_revision','category','archived'}));db.add(row);db.flush()
    save_category(db, row, payload.category,payload.archived);db.flush();record_revision(db,row,identity)
    if row.kind=='announcement' and row.published:
        from app.services.notifications import emit
        emit(db,'announcement',row.title,source_id=row.id)
    audit(db,identity.user_id,'public_content_created',row.id,published=row.published);db.commit();return serialize(row, db)

@router.put('/admin/content/{item_id}')
def update_content(item_id:str,payload:ContentInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);row=db.get(PublicContent,item_id)
    if not row:raise HTTPException(404,'Content not found.')
    if row.revision!=payload.expected_revision:raise HTTPException(409,'Content changed; reload first.')
    if payload.published and payload.archived:raise HTTPException(422,'Archived content cannot be published.')
    if not db.scalar(select(PublicationRevision.id).where(PublicationRevision.entity_type=='content',PublicationRevision.entity_id==row.id,PublicationRevision.revision==row.revision)):
        record_revision(db,row,identity)
    before=serialize(row,db)
    for key,value in payload.model_dump(exclude={'expected_revision','category','archived'}).items():setattr(row,key,value)
    save_category(db, row, payload.category,payload.archived)
    row.revision+=1;db.flush();record_revision(db,row,identity)
    if row.kind=='announcement' and row.published and not payload.archived and (not before['published'] or before['title']!=row.title or before['body']!=row.body):
        from app.services.notifications import emit
        emit(db,'announcement',row.title,source_id=row.id)
    audit(db,identity.user_id,'public_content_updated',row.id,published=row.published,archived=payload.archived,revision=row.revision,previous=before,current=serialize(row,db));db.commit();return serialize(row, db)

@router.get('/admin/content/{item_id}/history')
def content_history(item_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return history(db,'content',item_id)

@router.get('/admin/ai/questions')
def ai_questions(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[{key:getattr(row,key) for key in ('id','user_id','question','scope','status','citations','feedback','feedback_note','review_status','review_notes','created_at')} for row in db.scalars(select(AIQuestion).order_by(AIQuestion.created_at.desc()).limit(200))]}

class ReviewQuestion(Input):
    review_status:Literal['open','resolved']
    review_notes:str=Field(default='',max_length=2000)

@router.patch('/admin/ai/questions/{question_id}')
def review_question(question_id:str,payload:ReviewQuestion,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);row=db.get(AIQuestion,question_id)
    if not row:raise HTTPException(404,'Question not found.')
    row.review_status=payload.review_status;row.review_notes=payload.review_notes
    audit(db,identity.user_id,'ai_question_reviewed',row.id);db.commit();return {'message':'Review saved.'}

@router.get('/staff/customers')
def customer_lookup(q:str='',identity=Depends(require_staff),db:Session=Depends(get_db)):
    if len(q)>80:raise HTTPException(422,'Search is too long.')
    query=select(User).where(User.role=='customer')
    if identity.role!='admin':query=query.where(User.id.in_(select(SupportEnquiry.owner_id).where(SupportEnquiry.assigned_to==identity.user_id)))
    if q:query=query.where((User.name.ilike('%'+q+'%'))|(User.email.ilike('%'+q+'%')))
    return {'items':[public_user(row) for row in db.scalars(query.limit(50))]}

class CustomerEdit(Input):
    name:str=Field(min_length=1,max_length=200)
    phone:str=Field(default='',max_length=40)

@router.patch('/admin/users/{user_id}/profile')
def edit_customer(user_id:str,payload:CustomerEdit,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);row=db.get(User,user_id)
    if not row:raise HTTPException(404,'Account not found.')
    if not payload.name.strip():raise HTTPException(422,'Name cannot be blank.')
    row.name=payload.name.strip();row.phone=payload.phone.strip()
    audit(db,identity.user_id,'user_profile_admin_updated',row.id);db.commit();return public_user(row)
