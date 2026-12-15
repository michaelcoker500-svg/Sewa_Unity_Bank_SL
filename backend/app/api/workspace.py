from fastapi import Query
from app.services.notifications import visible
from decimal import Decimal, ROUND_HALF_UP
import time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.auth import Input
from app.core.security import authenticated_user, require_staff
from app.database.connection import get_db
from app.models.banking import Account, AuditEvent, Conversation, Message, Notification, Simulation, SupportEnquiry, SupportReply, Transaction, User
from app.services.local import audit, public_user, visible_message, write_lock

router = APIRouter(prefix='/api', tags=['workspace'])

def data(row, *fields): return {name: getattr(row, name) for name in fields}

@router.get('/profile')
def profile(identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    return public_user(db.get(User, identity.user_id))

class ProfileInput(Input):
    name: str = Field(min_length=1, max_length=200)
    phone: str = Field(default='', max_length=40)

@router.patch('/profile')
def update_profile(payload: ProfileInput, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    write_lock(db, identity)
    if not payload.name.strip(): raise HTTPException(422, 'Enter your name.')
    user = db.get(User, identity.user_id); user.name, user.phone = payload.name.strip(), payload.phone.strip()
    audit(db, user.id, 'profile_updated', user.id); db.commit(); return public_user(user)

def accounts_for(db, owner):
    accounts = db.scalars(select(Account).where(Account.owner_id == owner)).all()
    return [dict(id=a.id, label=a.label, currency=a.currency, accountNumber=a.id[:8].upper(),
                 balance=(db.scalar(select(func.coalesce(func.sum(Transaction.amount_cents), 0)).where(Transaction.account_id == a.id)) or 0)/100,
                 simulated=True) for a in accounts]

@router.get('/accounts')
def accounts(identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    return {'items': accounts_for(db, identity.user_id)}

@router.get('/transactions')
def transactions(limit: int=50, offset: int=0, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    rows = db.scalars(select(Transaction).join(Account).where(Account.owner_id == identity.user_id).order_by(Transaction.created_at.desc()).limit(min(max(limit,1),100)).offset(max(offset,0))).all()
    return {'items': [dict(id=r.id, description=r.description, amount=r.amount_cents/100, type='credit' if r.amount_cents>0 else 'debit', date=r.created_at, simulated=True) for r in rows]}

class LedgerInput(Input):
    amount: Decimal = Field(gt=0, le=1000000, max_digits=9, decimal_places=2, allow_inf_nan=False)
    kind: str = Field(pattern='^(deposit|withdrawal)$')
    description: str = Field(default='Educational simulation', min_length=1, max_length=200)

@router.post('/accounts/{account_id}/transactions', status_code=201)
def create_transaction(account_id: str, payload: LedgerInput, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    write_lock(db, identity)
    account = db.get(Account, account_id)
    if not account or account.owner_id != identity.user_id: raise HTTPException(404, 'Account not found.')
    amount = int((payload.amount * 100).quantize(Decimal('1'), rounding=ROUND_HALF_UP))
    balance = db.scalar(select(func.coalesce(func.sum(Transaction.amount_cents), 0)).where(Transaction.account_id == account.id))
    if payload.kind == 'withdrawal':
        if amount > balance: raise HTTPException(409, 'Insufficient simulated balance.')
        amount = -amount
    entry = Transaction(account_id=account.id, amount_cents=amount, description=payload.description)
    db.add(entry); db.flush(); audit(db, identity.user_id, 'simulation_transaction', entry.id, amount_cents=amount)
    db.commit(); return {'id': entry.id, 'simulated': True, 'balance': (balance+amount)/100}

@router.get('/simulations')
def simulations(identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    rows = db.scalars(select(Simulation).where(Simulation.owner_id == identity.user_id).order_by(Simulation.created_at.desc()).limit(100)).all()
    return {'items': [data(r,'id','kind','inputs','result','created_at') for r in rows]}

class SupportInput(Input):
    subject: str = Field(min_length=1, max_length=200)
    category: str = Field(default='General', min_length=1, max_length=80)
    body: str = Field(min_length=1, max_length=10000)

@router.get('/support')
def support(identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    query = select(SupportEnquiry)
    if identity.role == 'customer': query = query.where(SupportEnquiry.owner_id == identity.user_id)
    elif identity.role == 'staff': query = query.where((SupportEnquiry.assigned_to == identity.user_id) | (SupportEnquiry.assigned_to.is_(None)))
    rows = db.scalars(query.order_by(SupportEnquiry.created_at.desc()).limit(100)).all()
    return {'items': [data(r,'id','subject','category','body','status','assigned_to','created_at') for r in rows]}

@router.post('/support', status_code=201)
def create_support(payload: SupportInput, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    write_lock(db, identity)
    if not payload.subject.strip() or not payload.body.strip(): raise HTTPException(422,'Enter a subject and message.')
    row = SupportEnquiry(owner_id=identity.user_id, **payload.model_dump()); db.add(row); db.flush()
    audit(db, identity.user_id, 'support_created', row.id); db.commit(); return {'id': row.id}

def permitted_enquiry(db, identity, enquiry_id):
    row = db.get(SupportEnquiry, enquiry_id)
    if not row or (identity.role == 'customer' and row.owner_id != identity.user_id) or (identity.role == 'staff' and row.assigned_to not in (None,identity.user_id)):
        raise HTTPException(404, 'Enquiry not found.')
    return row

@router.get('/support/{enquiry_id}/replies')
def replies(enquiry_id: str, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    permitted_enquiry(db,identity,enquiry_id)
    return {'items': [data(r,'id','body','author_id','created_at') for r in db.scalars(select(SupportReply).where(SupportReply.enquiry_id==enquiry_id).order_by(SupportReply.created_at)).all()]}

class ReplyInput(Input):
    body: str = Field(min_length=1, max_length=10000)

@router.post('/support/{enquiry_id}/replies', status_code=201)
def reply(enquiry_id: str, payload: ReplyInput, identity=Depends(authenticated_user), db: Session=Depends(get_db)):
    write_lock(db, identity); row=permitted_enquiry(db,identity,enquiry_id)
    if not payload.body.strip(): raise HTTPException(422,'Enter a reply.')
    if identity.role == 'staff': row.assigned_to=identity.user_id; row.status='in_progress'
    db.add(SupportReply(enquiry_id=row.id, author_id=identity.user_id, body=payload.body))
    if row.owner_id != identity.user_id:
        from app.services.notifications import emit
        emit(db,'support','Your support enquiry has a new reply.',source_id=row.id,owner_id=row.owner_id)
    audit(db,identity.user_id,'support_reply',row.id);db.commit();return {'message':'Reply saved.'}

class SupportState(Input):
    status: str = Field(pattern='^(open|in_progress|closed)$')

@router.patch('/support/{enquiry_id}')
def support_status(enquiry_id: str,payload:SupportState,identity=Depends(require_staff),db:Session=Depends(get_db)):
    write_lock(db,identity);row=permitted_enquiry(db,identity,enquiry_id);row.status=payload.status
    if identity.role=='staff':row.assigned_to=identity.user_id
    audit(db,identity.user_id,'support_status',row.id,status=payload.status);db.commit();return {'message':'Status updated.'}

@router.get('/notifications')
def notifications(identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    return {'items':[item for r in db.scalars(select(Notification).where(Notification.owner_id==identity.user_id).order_by(Notification.created_at.desc()).limit(200)) if (item:=visible(db,identity,r))]}

@router.post('/notifications/read-all')
def read_all_notifications(identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    write_lock(db,identity)
    for row in db.scalars(select(Notification).where(Notification.owner_id==identity.user_id,Notification.read_at.is_(None))):
        if visible(db,identity,row):row.read_at=int(time.time())
    db.commit();return {'message':'Your visible notifications are marked read.'}

@router.patch('/notifications/{notification_id}')
def read_notification(notification_id:str,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    write_lock(db, identity)
    row=db.get(Notification,notification_id)
    if not row or row.owner_id!=identity.user_id:raise HTTPException(404,'Notification not found.')
    row.read_at=int(time.time());db.commit();return {'message':'Notification read.'}

@router.get('/conversations')
def conversations(limit:int=Query(default=30,ge=1,le=100),offset:int=Query(default=0,ge=0),identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    rows=db.scalars(select(Conversation).where(Conversation.owner_id==identity.user_id).order_by(Conversation.created_at.desc(),Conversation.id).offset(offset).limit(limit)).all()
    return {'items':[dict(id=r.id,title=r.title,date=r.created_at,topic='Educational banking',preview='Open to view saved messages') for r in rows]}

@router.get('/conversations/{conversation_id}')
def conversation(conversation_id:str,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    row=db.get(Conversation,conversation_id)
    if not row or row.owner_id!=identity.user_id:raise HTTPException(404,'Conversation not found.')
    messages=db.scalars(select(Message).where(Message.conversation_id==row.id).order_by(Message.position)).all()
    return {'id':row.id,'title':row.title,'messages':[visible_message(db,identity,m) for m in messages]}

@router.delete('/conversations/{conversation_id}')
def delete_conversation(conversation_id:str,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    write_lock(db, identity)
    row=db.get(Conversation,conversation_id)
    if not row or row.owner_id!=identity.user_id:raise HTTPException(404,'Conversation not found.')
    db.delete(row);audit(db,identity.user_id,'conversation_deleted',row.id);db.commit();return {'message':'Conversation deleted.'}

class ConversationTitle(Input):
    title:str=Field(min_length=1,max_length=120)

@router.patch('/conversations/{conversation_id}')
def rename_conversation(conversation_id:str,payload:ConversationTitle,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    write_lock(db,identity);row=db.get(Conversation,conversation_id)
    if not row or row.owner_id!=identity.user_id:raise HTTPException(404,'Conversation not found.')
    if not payload.title.strip():raise HTTPException(422,'Enter a title.')
    previous=row.title;row.title=payload.title.strip();audit(db,identity.user_id,'conversation_renamed',row.id,previous=previous,current=row.title)
    db.commit();return {'id':row.id,'title':row.title}
