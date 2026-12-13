from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, StrictBool
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.auth import Signup, Input
from app.core.security import hash_password, require_admin, require_staff
from app.database.connection import get_db
from app.models.banking import Account, AppSetting, AuditEvent, Conversation, DocumentVersion, Fee, Message, Product, SupportEnquiry, User
from app.services.local import audit, change_role, public_user, write_lock

router=APIRouter(prefix='/api',tags=['administration'])

@router.get('/admin/users')
def users(limit:int=50,offset:int=0,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[public_user(u) for u in db.scalars(select(User).order_by(User.created_at).limit(min(max(limit,1),100)).offset(max(offset,0))).all()]}

class CreateUser(Signup):
    role: Literal['customer','staff','admin']='staff'

@router.post('/admin/users',status_code=201)
def create_user(payload:CreateUser,identity=Depends(require_admin),db:Session=Depends(get_db)):
    hashed=hash_password(payload.password);write_lock(db,identity,admin=True)
    if db.scalar(select(User).where(User.email==payload.email)):raise HTTPException(409,'An account already exists.')
    user=User(name=payload.name,email=payload.email,password_hash=hashed,role=payload.role);db.add(user);db.flush()
    if user.role=='customer':db.add(Account(owner_id=user.id))
    audit(db,identity.user_id,'user_created',user.id,role=user.role);db.commit();return public_user(user)

class UserAccess(Input):
    expected_role: Literal['customer','staff','admin']
    role: Literal['customer','staff','admin']
    active: StrictBool=True

@router.patch('/admin/users/{user_id}')
def update_user(user_id:str,payload:UserAccess,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return change_role(db,identity,user_id,payload.expected_role,payload.role,payload.active)

def audit_rows(db,security=False):
    query=select(AuditEvent)
    if security:query=query.where(AuditEvent.action.in_(['login_failed','login_succeeded','user_access_changed','password_changed','operator_password_reset']))
    rows=db.scalars(query.order_by(AuditEvent.created_at.desc()).limit(100)).all()
    return [dict(id=r.id,action=r.action,event=r.action,actor=r.actor_id or 'System',target=r.target,details=r.details,
                 detail=str(r.details),timestamp=r.created_at,created_at=r.created_at) for r in rows]

@router.get('/admin/audit-logs')
def audit_logs(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':audit_rows(db)}

@router.get('/admin/security-events')
def security_events(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':audit_rows(db,True)}

def stats(db,identity):
    if identity.role=='admin':
        metrics=[('Registered users',db.scalar(select(func.count()).select_from(User))),
                 ('Conversations',db.scalar(select(func.count()).select_from(Conversation))),
                 ('Document versions',db.scalar(select(func.count()).select_from(DocumentVersion))),
                 ('Audit events',db.scalar(select(func.count()).select_from(AuditEvent)))]
    else:
        metrics=[('My uploaded versions',db.scalar(select(func.count()).select_from(DocumentVersion).where(DocumentVersion.uploaded_by==identity.user_id))),
                 ('Available support cases',db.scalar(select(func.count()).select_from(SupportEnquiry).where((SupportEnquiry.assigned_to==identity.user_id)|(SupportEnquiry.assigned_to.is_(None)))))]
    return {'metrics':[{'label':name,'value':value} for name,value in metrics],'source':'sqlite'}

@router.get('/admin/dashboard')
def admin_dashboard(identity=Depends(require_admin),db:Session=Depends(get_db)):return stats(db,identity)

@router.get('/staff/dashboard')
def staff_dashboard(identity=Depends(require_staff),db:Session=Depends(get_db)):return stats(db,identity)

@router.get('/staff/unanswered-questions')
@router.get('/staff/knowledge-gaps')
def knowledge_gaps(identity=Depends(require_staff),db:Session=Depends(get_db)):
    rows=db.scalars(select(Message).where(Message.sender=='assistant',Message.mode=='unavailable').order_by(Message.created_at.desc()).limit(100)).all()
    return {'items':[dict(id=r.id,question='An educational question had no matching approved source.',status='Unresolved',created_at=r.created_at) for r in rows]}

class ProductInput(Input):
    name:str=Field(min_length=1,max_length=200)
    category:str=Field(min_length=1,max_length=80)
    description:str=Field(min_length=1,max_length=3000)
    interestRate:str=Field(default='',max_length=100)
    minDeposit:str=Field(default='',max_length=100)
    published:StrictBool=True

class FeeInput(Input):
    service:str=Field(min_length=1,max_length=200)
    category:str=Field(min_length=1,max_length=80)
    fee:str=Field(min_length=1,max_length=200)
    notes:str=Field(default='',max_length=3000)
    published:StrictBool=True

@router.get('/admin/products')
def admin_products(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[dict(id=r.id,name=r.name,category=r.category,description=r.description,summary=r.description,published=r.published,**r.terms) for r in db.scalars(select(Product)).all()]}

@router.get('/admin/fees')
def admin_fees(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[dict(id=r.id,service=r.service,category=r.category,fee=r.fee,notes=r.notes,published=r.published) for r in db.scalars(select(Fee)).all()]}

def save_catalog(db,identity,model,payload,item_id=None):
    write_lock(db,identity,admin=True)
    row=db.get(model,item_id) if item_id else model()
    if row is None:raise HTTPException(404,'Catalog item not found.')
    values=payload.model_dump()
    if model is Product:values['terms']={name:values.pop(name) for name in ('interestRate','minDeposit')}
    for key,value in values.items():setattr(row,key,value)
    db.add(row);db.flush();audit(db,identity.user_id,'catalog_saved',row.id,table=model.__tablename__);db.commit();return {'id':row.id}

@router.post('/admin/products',status_code=201)
def add_product(payload:ProductInput,identity=Depends(require_admin),db:Session=Depends(get_db)):return save_catalog(db,identity,Product,payload)
@router.patch('/admin/products/{item_id}')
def edit_product(item_id:str,payload:ProductInput,identity=Depends(require_admin),db:Session=Depends(get_db)):return save_catalog(db,identity,Product,payload,item_id)
@router.post('/admin/fees',status_code=201)
def add_fee(payload:FeeInput,identity=Depends(require_admin),db:Session=Depends(get_db)):return save_catalog(db,identity,Fee,payload)
@router.patch('/admin/fees/{item_id}')
def edit_fee(item_id:str,payload:FeeInput,identity=Depends(require_admin),db:Session=Depends(get_db)):return save_catalog(db,identity,Fee,payload,item_id)

class SettingsInput(Input):
    bankName:str=Field(min_length=1,max_length=150)
    currency:Literal['SLE']='SLE'
    requireCitations:Literal[True]=True
    strictComplianceMode:Literal[True]=True

@router.get('/admin/settings')
def get_settings(identity=Depends(require_admin),db:Session=Depends(get_db)):
    row=db.get(AppSetting,'display')
    return row.value if row else {'bankName':'BankWise educational simulation','currency':'SLE','requireCitations':True,'strictComplianceMode':True}

@router.put('/admin/settings')
def set_settings(payload:SettingsInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);row=db.get(AppSetting,'display')
    if not row:row=AppSetting(key='display');db.add(row)
    row.value=payload.model_dump();audit(db,identity.user_id,'settings_updated','display');db.commit();return row.value
