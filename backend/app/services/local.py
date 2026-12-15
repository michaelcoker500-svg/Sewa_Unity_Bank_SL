"""Shared ownership, write serialization, audit and document authorization."""
import time
from fastapi import HTTPException
from sqlalchemy import delete, func, select, text
from app.models.banking import AppSetting, AuditEvent, User, LoginSession, Document, DocumentVersion, Account, DocumentPermission, DocumentChunk

def public_user(user):
    return dict(id=user.id, user_id=user.id, name=user.name, email=user.email,
                phone=user.phone, role=user.role, active=user.active, created_at=user.created_at)

def audit(db, actor, action, target='', **details):
    db.add(AuditEvent(actor_id=actor, action=action, target=target, details=details))

def write_lock(db, identity=None, admin=False):
    # SQLite has one writer: establish the write lock before reading invariants.
    db.rollback()
    db.execute(text('BEGIN IMMEDIATE'))
    if identity:
        actor = db.get(User, identity.user_id)
        if not actor or not actor.active or actor.role not in ('customer', 'staff', 'admin'):
            raise HTTPException(403, 'Account access unavailable.')
        if actor.role != identity.role: raise HTTPException(403, 'Role changed; retry the request.')
        if identity.session_hash:
            session = db.get(LoginSession, identity.session_hash)
            if not session or session.expires_at <= int(time.time()): raise HTTPException(401, 'Session expired. Sign in again.')
        if admin and actor.role != 'admin': raise HTTPException(403, 'Administrator permission required.')

def change_role(db, identity, target_id, expected_role, new_role, active):
    write_lock(db, identity, admin=True)
    user = db.get(User, target_id)
    if not user: raise HTTPException(404, 'User not found.')
    if user.role != expected_role: raise HTTPException(409, 'Account changed; reload before retrying.')
    administrators = db.scalar(select(func.count()).select_from(User).where(User.role == 'admin', User.active.is_(True)))
    if user.role == 'admin' and user.active and (new_role != 'admin' or not active) and administrators <= 1:
        raise HTTPException(409, 'The last active administrator cannot be removed or disabled.')
    previous = user.role
    user.role, user.active = new_role, active
    if new_role == 'customer' and not db.scalar(select(Account).where(Account.owner_id == user.id)):
        db.add(Account(owner_id=user.id))
    db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    audit(db, identity.user_id, 'user_access_changed', user.id, previous_role=previous, role=new_role, active=active)
    db.commit()
    return public_user(user)

def can_read_version(db, identity, version, published_only=False):
    document = db.get(Document, version.document_id)
    if not document or document.is_kyc or document.archived or document.deleted_at: return False
    scope = document.classification.upper()
    if published_only and scope == 'RESTRICTED': return False
    role = identity.role if identity else 'public'
    published = version.status == 'published' and version.processing_status == 'ready'
    if published_only and (not published or not document.retrieval_enabled): return False
    if role == 'admin': return True
    if scope == 'ADMIN': return False
    granted = bool(identity and db.get(DocumentPermission, (document.id, identity.user_id)))
    if scope == 'RESTRICTED':
        # Uploading a draft permits its owner to inspect it, never retrieve restricted knowledge.
        return granted and published or bool(not published_only and identity and document.owner_id == identity.user_id and not published)
    if not published:
        return bool(not published_only and identity and role == 'staff' and document.owner_id == identity.user_id)
    return scope == 'PUBLIC' or (identity and scope == 'CUSTOMER') or (role == 'staff' and scope == 'STAFF')


def visible_message(db, identity, message):
    citations = message.citations or []
    if citations and any(not (v := db.get(DocumentVersion, c.get('version_id'))) or
                         not can_read_version(db, identity, v, published_only=True) or
                         (c.get('text_sha256') and c['text_sha256'] != v.text_sha256) or
                         not (chunk := db.get(DocumentChunk, c.get('chunk_id'))) or chunk.version_id != v.id for c in citations):
        return dict(id=message.id, sender=message.sender, text='This answer is unavailable because its sources were retired or your access changed.',
                    content='This answer is unavailable because its sources were retired or your access changed.', mode='revoked', citations=[], created_at=message.created_at)
    return dict(id=message.id, sender=message.sender, text=message.content, content=message.content,
                mode=message.mode, citations=display_citations(db,identity,citations), created_at=message.created_at)


def display_citations(db,identity,citations):
    if identity and identity.role=='admin':return citations
    allowed={'chunk_id','version_id','document_id','documentName','document_title','page','page_end','section','section_heading','reference','snippet','version','classification'}
    result=[]
    for source in citations:
        item={key:value for key,value in source.items() if key in allowed}
        document=db.get(Document,source.get('document_id'))
        policy=db.get(AppSetting,'document-policy:'+document.id) if document else None
        if document and document.classification=='PUBLIC' and policy and policy.value.get('public_download',False):
            item['original_filename']=source.get('original_filename')
        result.append(item)
    return result
