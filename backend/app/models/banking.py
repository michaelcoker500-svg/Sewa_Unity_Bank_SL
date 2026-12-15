"""SQLite application schema. Monetary ledger entries use integer cents."""
import time
from uuid import uuid4
from sqlalchemy import Boolean, CheckConstraint, Column, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from app.database.connection import Base

def identifier(): return str(uuid4())
def now(): return int(time.time())

class Record:
    id = Column(String, primary_key=True, default=identifier)
    created_at = Column(Integer, nullable=False, default=now)

class SchemaVersion(Base):
    __tablename__ = 'schema_version'
    id = Column(Integer, primary_key=True)
    version = Column(Integer, nullable=False)

class User(Record, Base):
    __tablename__ = 'users'
    email = Column(String(254), nullable=False, unique=True, index=True)
    name = Column(String(200), nullable=False)
    phone = Column(String(40), nullable=False, default='')
    password_hash = Column(Text, nullable=False)
    role = Column(String, nullable=False, default='customer')
    active = Column(Boolean, nullable=False, default=True)
    __table_args__ = (CheckConstraint("role IN ('customer','staff','admin')"),)

class LoginSession(Base):
    __tablename__ = 'login_sessions'
    token_hash = Column(String(64), primary_key=True)
    user_id = Column(String, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    expires_at = Column(Integer, nullable=False)

class LoginAttempt(Record, Base):
    __tablename__ = 'login_attempts'
    fingerprint = Column(String(64), nullable=False, index=True)

class Account(Record, Base):
    __tablename__ = 'simulation_accounts'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False, index=True)
    label = Column(String, nullable=False, default='Simulated savings')
    currency = Column(String, nullable=False, default='SLE')

class Transaction(Record, Base):
    __tablename__ = 'simulation_transactions'
    account_id = Column(String, ForeignKey('simulation_accounts.id'), nullable=False, index=True)
    amount_cents = Column(Integer, nullable=False)
    description = Column(String(200), nullable=False)
    __table_args__ = (CheckConstraint('amount_cents <> 0'),)

class Product(Record, Base):
    __tablename__ = 'products'
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    terms = Column(JSON, nullable=False, default=dict)
    published = Column(Boolean, nullable=False, default=True)

class Fee(Record, Base):
    __tablename__ = 'fees'
    service = Column(String, nullable=False)
    category = Column(String, nullable=False)
    fee = Column(String, nullable=False)
    notes = Column(Text, nullable=False, default='')
    published = Column(Boolean, nullable=False, default=True)

class Simulation(Record, Base):
    __tablename__ = 'financial_simulations'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False, index=True)
    kind = Column(String, nullable=False)
    inputs = Column(JSON, nullable=False)
    result = Column(JSON, nullable=False)

class SupportEnquiry(Record, Base):
    __tablename__ = 'support_enquiries'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False, index=True)
    assigned_to = Column(String, ForeignKey('users.id'))
    subject = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    body = Column(Text, nullable=False)
    status = Column(String, nullable=False, default='open')

class SupportReply(Record, Base):
    __tablename__ = 'support_replies'
    enquiry_id = Column(String, ForeignKey('support_enquiries.id'), nullable=False, index=True)
    author_id = Column(String, ForeignKey('users.id'), nullable=False)
    body = Column(Text, nullable=False)

class Notification(Record, Base):
    __tablename__ = 'notifications'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False, index=True)
    message = Column(Text, nullable=False)
    read_at = Column(Integer)

class Document(Record, Base):
    __tablename__ = 'documents'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False)
    title = Column(String(200), nullable=False)
    classification = Column(String, nullable=False)
    description = Column(Text, nullable=False, default='', server_default='')
    category = Column(String(100), nullable=False, default='General', server_default='General')
    archived = Column(Boolean, nullable=False, default=False, server_default='0')
    retrieval_enabled = Column(Boolean, nullable=False, default=True, server_default='1')
    is_kyc = Column(Boolean, nullable=False, default=False, server_default='0')
    deleted_at = Column(Integer)
    revision = Column(Integer, nullable=False, default=1, server_default='1')
    __table_args__ = (CheckConstraint("classification IN ('PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED')"),)

class DocumentPermission(Base):
    __tablename__ = 'document_permissions'
    document_id = Column(String, ForeignKey('documents.id'), primary_key=True)
    user_id = Column(String, ForeignKey('users.id'), primary_key=True)

class DocumentVersion(Record, Base):
    __tablename__ = 'document_versions'
    document_id = Column(String, ForeignKey('documents.id'), nullable=False, index=True)
    version = Column(Integer, nullable=False, default=1)
    filename = Column(String, nullable=False)
    storage_key = Column(String, nullable=False, unique=True)
    mime_type = Column(String, nullable=False)
    size = Column(Integer, nullable=False)
    sha256 = Column(String(64), nullable=False)
    status = Column(String, nullable=False, default='review')
    processing_status = Column(String, nullable=False, default='pending')
    uploaded_by = Column(String, ForeignKey('users.id'), nullable=False)
    reviewed_by = Column(String, ForeignKey('users.id'))
    extracted_text = Column(Text, nullable=False, default='', server_default='')
    text_sha256 = Column(String(64), nullable=False, default='', server_default='')
    page_count = Column(Integer)
    processing_error = Column(String(200), nullable=False, default='', server_default='')
    processed_at = Column(Integer)
    __table_args__ = (UniqueConstraint('document_id', 'version'),)

class DocumentChunk(Record, Base):
    __tablename__ = 'document_chunks'
    version_id = Column(String, ForeignKey('document_versions.id'), nullable=False, index=True)
    page = Column(Integer)
    page_end = Column(Integer)
    sequence = Column(Integer, nullable=False, default=0, server_default='0')
    section_heading = Column(String(300), nullable=False, default='', server_default='')
    reference = Column(String(300), nullable=False, default='', server_default='')
    content = Column(Text, nullable=False)
    start = Column(Integer, nullable=False)
    end = Column(Integer, nullable=False)
    __table_args__ = (UniqueConstraint('version_id', 'sequence'),)

class Conversation(Record, Base):
    __tablename__ = 'conversations'
    owner_id = Column(String, ForeignKey('users.id'), nullable=False, index=True)
    title = Column(String(120), nullable=False)

class Message(Record, Base):
    __tablename__ = 'messages'
    conversation_id = Column(String, ForeignKey('conversations.id', ondelete='CASCADE'), nullable=False, index=True)
    sender = Column(String, nullable=False)
    position = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    mode = Column(String, nullable=False, default='unavailable')
    citations = Column(JSON, nullable=False, default=list)
    __table_args__ = (UniqueConstraint('conversation_id', 'position'),)

class AuditEvent(Record, Base):
    __tablename__ = 'audit_events'
    actor_id = Column(String)
    action = Column(String, nullable=False, index=True)
    target = Column(String, nullable=False, default='')
    details = Column(JSON, nullable=False, default=dict)

class AppSetting(Base):
    __tablename__ = 'app_settings'
    key = Column(String, primary_key=True)
    value = Column(JSON, nullable=False)

class PublicContent(Record, Base):
    __tablename__ = 'public_content'
    slug = Column(String(100), nullable=False, unique=True)
    kind = Column(String, nullable=False)
    title = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    published = Column(Boolean, nullable=False, default=False)
    revision = Column(Integer, nullable=False, default=1)
    __table_args__ = (CheckConstraint("kind IN ('page','faq','announcement','contact')"),)

class AIQuestion(Record, Base):
    __tablename__ = 'ai_questions'
    user_id = Column(String, ForeignKey('users.id'), index=True)
    fingerprint = Column(String(64), nullable=False, index=True)
    question = Column(Text, nullable=False)
    scope = Column(String, nullable=False)
    status = Column(String, nullable=False)
    citations = Column(JSON, nullable=False, default=list)
    receipt_hash = Column(String(64), nullable=False)
    feedback = Column(String(20))
    feedback_note = Column(String(1000), nullable=False, default='')
    review_status = Column(String, nullable=False, default='open')
    review_notes = Column(String(2000), nullable=False, default='')


class StaffInvitation(Record, Base):
    __tablename__ = 'staff_invitations'
    email = Column(String(254), nullable=False, index=True)
    token_hash = Column(String(64), nullable=False, unique=True)
    invited_by = Column(String, ForeignKey('users.id'), nullable=False)
    expires_at = Column(Integer, nullable=False)
    used_at = Column(Integer)
    revoked_at = Column(Integer)


class ContactMessage(Record, Base):
    __tablename__ = 'contact_messages'
    name = Column(String(200), nullable=False)
    email = Column(String(254), nullable=False)
    subject = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    category = Column(String(80), nullable=False)
    fingerprint = Column(String(64), nullable=False, index=True)
    status = Column(String, nullable=False, default='new')
    assigned_to = Column(String, ForeignKey('users.id'))
    revision = Column(Integer, nullable=False, default=1)
    __table_args__ = (CheckConstraint("status IN ('new','open','in_progress','resolved','closed')"),)


class ContactResponse(Record, Base):
    __tablename__ = 'contact_responses'
    message_id = Column(String, ForeignKey('contact_messages.id'), nullable=False, index=True)
    author_id = Column(String, ForeignKey('users.id'), nullable=False)
    body = Column(Text, nullable=False)
    kind = Column(String, nullable=False, default='internal_note')
    __table_args__ = (CheckConstraint("kind IN ('internal_note','recorded_response')"),)


class PublicationRevision(Record, Base):
    __tablename__ = 'publication_revisions'
    entity_type = Column(String(30), nullable=False)
    entity_id = Column(String, nullable=False, index=True)
    revision = Column(Integer, nullable=False)
    status = Column(String(30), nullable=False)
    payload = Column(JSON, nullable=False)
    actor_id = Column(String, ForeignKey('users.id'))
    __table_args__ = (UniqueConstraint('entity_type', 'entity_id', 'revision'),)
