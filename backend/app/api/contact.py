"""Persistent anonymous contact enquiries with protected internal handling."""
import hashlib
import time
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.auth import EmailInput, Input
from app.core.security import require_staff
from app.database.connection import get_db
from app.models.banking import ContactMessage, ContactResponse, User
from app.services.local import audit, write_lock

router=APIRouter(prefix='/api',tags=['contact enquiries'])


class ContactInput(EmailInput):
    name:str=Field(min_length=1,max_length=200)
    subject:str=Field(min_length=1,max_length=200)
    message:str=Field(min_length=1,max_length=5000)
    category:Literal['General enquiry','Account assistance','Banking products','Fees and charges','Technical support','Other']='General enquiry'
    website:str=Field(default='',max_length=200)

    @field_validator('name','subject','message')
    @classmethod
    def nonblank(cls,value):
        if not value.strip():raise ValueError('Enter a value.')
        return value.strip()


@router.post('/public/contact',status_code=201)
def submit(payload:ContactInput,request:Request,db:Session=Depends(get_db)):
    if payload.website:raise HTTPException(422,'The message could not be accepted.')
    fingerprint=hashlib.sha256(('contact|'+(request.client.host if request.client else 'local')).encode()).hexdigest()
    write_lock(db)
    count=db.scalar(select(func.count()).select_from(ContactMessage).where(ContactMessage.fingerprint==fingerprint,ContactMessage.created_at>int(time.time())-900))
    if count>=5:raise HTTPException(429,'Contact limit reached. Try again in 15 minutes.')
    row=ContactMessage(name=payload.name,email=payload.email,subject=payload.subject,body=payload.message,category=payload.category,fingerprint=fingerprint)
    db.add(row);db.flush();audit(db,None,'contact_received',row.id);db.commit()
    return {'id':row.id,'message':'Your enquiry was saved for the application team. No email has been sent.','delivery':'stored_locally'}


def permitted(db,identity,message_id):
    row=db.get(ContactMessage,message_id)
    if not row or (identity.role!='admin' and row.assigned_to not in (None,identity.user_id)):
        raise HTTPException(404,'Enquiry not found.')
    return row


def serialize(row):
    return {key:getattr(row,key) for key in ('id','name','email','subject','body','category','status','assigned_to','revision','created_at')}


@router.get('/staff/contact-messages')
def listing(q:str='',category:str='',status:str='',limit:int=25,offset:int=0,identity=Depends(require_staff),db:Session=Depends(get_db)):
    if len(q)>200:raise HTTPException(422,'Search is too long.')
    query=select(ContactMessage)
    if identity.role!='admin':query=query.where((ContactMessage.assigned_to==identity.user_id)|(ContactMessage.assigned_to.is_(None)))
    if q:query=query.where(ContactMessage.subject.ilike('%'+q+'%')|ContactMessage.name.ilike('%'+q+'%')|ContactMessage.email.ilike('%'+q+'%'))
    if category:query=query.where(ContactMessage.category==category)
    if status:query=query.where(ContactMessage.status==status)
    total=db.scalar(select(func.count()).select_from(query.subquery()))
    return {'items':[serialize(row) for row in db.scalars(query.order_by(ContactMessage.created_at.desc()).limit(min(max(limit,1),100)).offset(max(offset,0)))],'total':total}


class ContactUpdate(Input):
    expected_revision:int=Field(ge=1)
    status:Literal['new','open','in_progress','resolved','closed']
    assigned_to:str|None=None


@router.patch('/staff/contact-messages/{message_id}')
def update(message_id:str,payload:ContactUpdate,identity=Depends(require_staff),db:Session=Depends(get_db)):
    write_lock(db,identity);row=permitted(db,identity,message_id)
    if row.revision!=payload.expected_revision:raise HTTPException(409,'Enquiry changed. Reload before saving.')
    target=payload.assigned_to if identity.role=='admin' else identity.user_id
    if identity.role!='admin' and payload.assigned_to not in (None,identity.user_id):raise HTTPException(403,'Only an administrator can assign another handler.')
    if target:
        user=db.get(User,target)
        if not user or not user.active or user.role not in ('staff','admin'):raise HTTPException(422,'Choose an active staff member or administrator.')
    before={'status':row.status,'assigned_to':row.assigned_to}
    row.status=payload.status;row.assigned_to=target;row.revision+=1
    audit(db,identity.user_id,'contact_updated',row.id,previous=before,status=row.status,assigned_to=target)
    db.commit();return serialize(row)


@router.get('/staff/contact-messages/{message_id}/responses')
def responses(message_id:str,identity=Depends(require_staff),db:Session=Depends(get_db)):
    permitted(db,identity,message_id)
    return {'items':[{key:getattr(row,key) for key in ('id','author_id','body','kind','created_at')} for row in db.scalars(select(ContactResponse).where(ContactResponse.message_id==message_id).order_by(ContactResponse.created_at))],
            'email_delivery_configured':False}


class ResponseInput(Input):
    body:str=Field(min_length=1,max_length=5000)
    kind:Literal['internal_note','recorded_response','email']='internal_note'


@router.post('/staff/contact-messages/{message_id}/responses',status_code=201)
def add_response(message_id:str,payload:ResponseInput,identity=Depends(require_staff),db:Session=Depends(get_db)):
    if payload.kind=='email':raise HTTPException(503,'Email delivery is not configured. Record an internal note or an independently delivered response instead.')
    if not payload.body.strip():raise HTTPException(422,'Enter a note.')
    write_lock(db,identity);row=permitted(db,identity,message_id)
    if identity.role=='staff' and row.assigned_to is None:row.assigned_to=identity.user_id;row.revision+=1
    response=ContactResponse(message_id=row.id,author_id=identity.user_id,body=payload.body.strip(),kind=payload.kind)
    db.add(response);db.flush()
    if payload.kind=='recorded_response':
        from app.services.notifications import emit
        owner=db.scalar(select(User).where(User.email==row.email))
        if owner:emit(db,'contact','A response to an enquiry using your email was recorded. Contact support for delivery status.',source_id=row.id,owner_id=owner.id)
    audit(db,identity.user_id,'contact_response_recorded',row.id,response_kind=payload.kind);db.commit()
    return {'id':response.id,'message':'Record saved internally. No email was sent.'}
