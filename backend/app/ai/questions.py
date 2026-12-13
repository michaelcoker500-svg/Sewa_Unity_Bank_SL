import hashlib
import secrets
import time
from fastapi import HTTPException
from sqlalchemy import func, select
from app.models.banking import AIQuestion

def fingerprint(request):
    return hashlib.sha256((request.client.host if request.client else 'local').encode()).hexdigest()

def check_rate(db,request,identity):
    if identity:return
    count=db.scalar(select(func.count()).select_from(AIQuestion).where(AIQuestion.fingerprint==fingerprint(request),AIQuestion.created_at>int(time.time())-600))
    if count>=20:raise HTTPException(429,'Public question limit reached. Please try again later.')

def record(db,request,identity,question,status,citations):
    receipt=secrets.token_urlsafe(32)
    row=AIQuestion(user_id=identity.user_id if identity else None,fingerprint=fingerprint(request),question=question,
                   scope=identity.role.upper() if identity else 'PUBLIC',status=status,citations=citations,
                   receipt_hash=hashlib.sha256(receipt.encode()).hexdigest())
    db.add(row);db.flush();return row,receipt
