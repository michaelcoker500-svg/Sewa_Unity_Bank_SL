import hashlib
import re
import time
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session
from app.core.security import COOKIE, authenticated_user, hash_password, issue_session, token_hash, verify_password
from app.database.connection import get_db
from app.models.banking import Account, LoginAttempt, LoginSession, Notification, User
from app.services.local import audit, public_user, write_lock

router = APIRouter(prefix='/api/auth', tags=['authentication'])
DUMMY = hash_password('not-an-account-password')

class Input(BaseModel):
    model_config = ConfigDict(extra='forbid')

class EmailInput(Input):
    email: str = Field(min_length=3, max_length=254)
    @field_validator('email')
    @classmethod
    def valid_email(cls, value):
        value = value.strip().lower()
        if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', value): raise ValueError('Enter a valid email.')
        return value

class Signup(EmailInput):
    password: str = Field(min_length=10, max_length=128)
    name: str = Field(min_length=1, max_length=200)
    @field_validator('name')
    @classmethod
    def nonblank(cls, value):
        if not value.strip(): raise ValueError('Enter your name.')
        return value.strip()

class Login(EmailInput):
    password: str = Field(min_length=1, max_length=128)

class PasswordChange(Input):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=10, max_length=128)

@router.post('/register', status_code=201)
def register(payload: Signup, response: Response, db: Session = Depends(get_db)):
    password = hash_password(payload.password)
    write_lock(db)
    if db.scalar(select(User).where(User.email == payload.email)):
        raise HTTPException(409, 'Account registration could not be completed. Try signing in or contact the administrator.')
    user = User(email=payload.email, name=payload.name, password_hash=password, role='customer')
    db.add(user); db.flush()
    db.add(Account(owner_id=user.id))
    db.add(Notification(owner_id=user.id, message='Your educational simulation account is ready. No real money is held.'))
    issue_session(db, user, response)
    audit(db, user.id, 'customer_registered', user.id)
    db.commit()
    return public_user(user)

@router.post('/login')
def login(payload: Login, request: Request, response: Response, db: Session = Depends(get_db)):
    fingerprint = hashlib.sha256((payload.email + '|' + (request.client.host if request.client else '')).encode()).hexdigest()
    count = db.scalar(select(func.count()).select_from(LoginAttempt).where(LoginAttempt.fingerprint == fingerprint, LoginAttempt.created_at > int(time.time())-900))
    if count >= 5: raise HTTPException(429, 'Too many sign-in attempts. Try again in 15 minutes.')
    user = db.scalar(select(User).where(User.email == payload.email))
    valid = verify_password(payload.password, user.password_hash if user else DUMMY)
    if not user or not valid or not user.active:
        db.add(LoginAttempt(fingerprint=fingerprint)); audit(db, None, 'login_failed', fingerprint)
        db.commit()
        raise HTTPException(401, 'Invalid credentials or unavailable account.')
    db.execute(delete(LoginAttempt).where(LoginAttempt.fingerprint == fingerprint))
    issue_session(db, user, response); audit(db, user.id, 'login_succeeded', user.id); db.commit()
    return public_user(user)

@router.get('/me')
def me(identity=Depends(authenticated_user), db: Session = Depends(get_db)):
    return public_user(db.get(User, identity.user_id))

@router.post('/logout')
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    db.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash(request.cookies.get(COOKIE, ''))))
    db.commit(); response.delete_cookie(COOKIE, path='/')
    return {'message': 'Signed out.'}

@router.post('/refresh')
def refresh(request: Request, response: Response, identity=Depends(authenticated_user), db: Session = Depends(get_db)):
    write_lock(db, identity)
    db.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash(request.cookies.get(COOKIE, ''))))
    user = db.get(User, identity.user_id); issue_session(db, user, response); db.commit()
    return public_user(user)

@router.post('/password')
def change_password(payload: PasswordChange, response: Response, identity=Depends(authenticated_user), db: Session = Depends(get_db)):
    write_lock(db, identity)
    user = db.get(User, identity.user_id)
    if not verify_password(payload.current_password, user.password_hash): raise HTTPException(403, 'Current password is incorrect.')
    user.password_hash = hash_password(payload.new_password)
    db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    issue_session(db, user, response); audit(db, user.id, 'password_changed', user.id); db.commit()
    return {'message': 'Password updated. Other sessions were revoked.'}

@router.post('/recovery')
def recovery(payload: EmailInput):
    return {'message': 'Contact your local BankWise administrator for a secure password reset. No email has been sent.'}
