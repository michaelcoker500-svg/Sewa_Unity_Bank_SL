from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, StrictBool
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.auth import Signup, Input
from app.core.security import hash_password, require_admin, require_staff
from app.database.connection import get_db
from app.models.banking import Account, AppSetting, AuditEvent, Conversation, DocumentVersion, Fee, LoginSession, Message, Product, SupportEnquiry, User
from app.services.local import audit, public_user, write_lock

router=APIRouter(prefix='/api',tags=['administration'])

@router.get('/admin/users')
def users(limit:int=50,offset:int=0,identity=Depends(require_admin),db:Session=Depends(get_db)):
    # The current installation is administrator-only. Retain legacy customer
    # and staff rows for history, but do not present them as manageable accounts.
    return {'items':[public_user(u) for u in db.scalars(select(User).where(User.role=='admin').order_by(User.created_at).limit(min(max(limit,1),100)).offset(max(offset,0))).all()]}

class CreateUser(Signup):
    pass

@router.post('/admin/users',status_code=201)
def create_user(payload:CreateUser,identity=Depends(require_admin),db:Session=Depends(get_db)):
    hashed=hash_password(payload.password);write_lock(db,identity,admin=True)
    if db.scalar(select(User).where(User.email==payload.email)):raise HTTPException(409,'An account already exists.')
    user=User(name=payload.name,email=payload.email,password_hash=hashed,role='admin');db.add(user);db.flush()
    audit(db,identity.user_id,'administrator_created',user.id,role=user.role);db.commit();return public_user(user)

class UserAccess(Input):
    expected_role: Literal['admin']
    expected_active: StrictBool
    active: StrictBool=True

@router.patch('/admin/users/{user_id}')
def update_user(user_id:str,payload:UserAccess,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);target=db.get(User,user_id)
    if not target or target.role!='admin':raise HTTPException(404,'Administrator account not found.')
    if target.active!=payload.expected_active:raise HTTPException(409,'Administrator account changed; reload before retrying.')
    if user_id==identity.user_id and not payload.active:raise HTTPException(409,'Use another administrator to remove your access.')
    if target.active and not payload.active:
        active_admins=db.scalar(select(func.count()).select_from(User).where(User.role=='admin',User.active.is_(True)))
        if active_admins<=1:raise HTTPException(409,'The last active administrator cannot be removed.')
    target.active=payload.active
    if not payload.active:db.query(LoginSession).filter(LoginSession.user_id==target.id).delete(synchronize_session=False)
    audit(db,identity.user_id,'administrator_access_changed',target.id,active=payload.active)
    db.commit();return public_user(target)

@router.delete('/admin/users/{user_id}')
def remove_user(user_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True)
    target=db.get(User,user_id)
    if not target:raise HTTPException(404,'Account not found.')
    if target.id==identity.user_id:raise HTTPException(409,'You cannot remove your own administrator access.')
    if target.role=='admin' and target.active:
        active_admins=db.scalar(select(func.count()).select_from(User).where(User.role=='admin',User.active.is_(True)))
        if active_admins<=1:raise HTTPException(409,'The last active administrator cannot be removed.')
    target.active=False
    db.query(LoginSession).filter(LoginSession.user_id==target.id).delete(synchronize_session=False)
    audit(db,identity.user_id,'account_access_removed',target.id,role=target.role,retained_record=True)
    db.commit()
    return {'message':'Account access removed. Historical records are retained for audit and data integrity.'}

def audit_rows(db,security=False):
    query=select(AuditEvent)
    if security:query=query.where(AuditEvent.action.in_(['login_failed','login_succeeded','user_access_changed','password_changed','operator_password_reset']))
    rows=db.scalars(query.order_by(AuditEvent.created_at.desc()).limit(100)).all()
    return [dict(id=r.id,action=r.action,event=r.action,actor=(db.get(User,r.actor_id).name if r.actor_id and db.get(User,r.actor_id) else r.actor_id or 'System'),target=r.target,details=r.details,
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
