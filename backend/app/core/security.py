"""Opaque sessions: hashed at rest, HttpOnly cookies, server-resolved roles."""
import hashlib, hmac, os, secrets, time
from dataclasses import dataclass
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.connection import get_db
from app.models.banking import LoginSession, User
COOKIE = 'bankwise_session'
RUNTIME_COOKIE = 'bankwise_runtime'
# A backend restart deliberately invalidates cookies issued by the previous
# run, even when the browser restores its previous tab/session cookies.
RUNTIME_ID = os.environ.get('BANKWISE_RUNTIME_ID') or secrets.token_urlsafe(24)
def hash_password(password):
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=16384, r=8, p=1, dklen=32, maxmem=67108864)
    return 'scrypt$' + salt.hex() + '$' + digest.hex()
def verify_password(password, encoded):
    try:
        algorithm, salt, expected = encoded.split('$')
        if algorithm != 'scrypt': return False
        actual = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1, dklen=32, maxmem=67108864)
        return hmac.compare_digest(actual, bytes.fromhex(expected))
    except (ValueError, TypeError): return False
def token_hash(value): return hashlib.sha256(value.encode()).hexdigest()
def issue_session(db, user, response: Response):
    token = secrets.token_urlsafe(32)
    db.add(LoginSession(token_hash=token_hash(token), user_id=user.id, expires_at=int(time.time()) + settings.session_hours * 3600))
    response.set_cookie(COOKIE, token, httponly=True, secure=settings.cookie_secure, samesite='lax', path='/')
    response.set_cookie(RUNTIME_COOKIE, RUNTIME_ID, httponly=True, secure=settings.cookie_secure, samesite='lax', path='/')
@dataclass(frozen=True)
class Identity:
    user_id: str
    role: str
    session_hash: str = ''

def authenticated_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE, '')
    if not token or len(token) > 256: raise HTTPException(401, 'Sign in required.')
    if not hmac.compare_digest(request.cookies.get(RUNTIME_COOKIE, ''), RUNTIME_ID):
        raise HTTPException(401, 'Application restarted. Sign in again.')
    session = db.get(LoginSession, token_hash(token))
    if not session or session.expires_at <= int(time.time()): raise HTTPException(401, 'Session expired. Sign in again.')
    user = db.get(User, session.user_id)
    if not user or not user.active: raise HTTPException(401, 'Account access unavailable.')
    if user.role not in ('customer', 'staff', 'admin'): raise HTTPException(403, 'No permitted role assigned.')
    if settings.admin_only_mode and user.role != 'admin': raise HTTPException(403, 'Administrator access is required.')
    return Identity(user.id, user.role, session.token_hash)
def require_roles(*allowed):
    def authorize(identity: Identity = Depends(authenticated_user)):
        if identity.role not in allowed: raise HTTPException(403, 'Insufficient permission.')
        return identity
    return authorize
require_customer = require_roles('customer', 'staff', 'admin')
require_staff = require_roles('staff', 'admin')
require_admin = require_roles('admin')


def optional_identity(request: Request, db: Session = Depends(get_db)):
    # A supplied invalid cookie is rejected rather than silently gaining public access.
    if not request.cookies.get(COOKIE): return None
    return authenticated_user(request, db)
