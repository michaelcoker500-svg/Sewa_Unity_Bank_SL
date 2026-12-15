"""Public catalogs/calculators and authenticated, source-aware chat."""
import re
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, StrictBool, ValidationError, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.core.security import require_customer, optional_identity, authenticated_user
from app.core.config import settings
from app.database.connection import get_db
from app.models.banking import Product, Fee, Simulation, Conversation, Message, DocumentChunk, DocumentVersion, Document
from app.calculations.simulations import loan, savings
from app.ai.groq_service import ChatTurn, GroqServiceError, generate_answer
from app.services.local import audit, can_read_version, write_lock, display_citations
from app.documents.library import retrieve, citation, eligible_sources
from app.ai.questions import check_rate, consume_attempt, record
from app.models.banking import AIQuestion
import hashlib, hmac
router=APIRouter(prefix='/api',tags=['bankwise'])

class LoanCalcRequest(BaseModel):
    principal: float=Field(gt=0,le=1_000_000_000,allow_inf_nan=False)
    annual_rate: float=Field(ge=0,le=100,allow_inf_nan=False)
    months: int=Field(gt=0,le=360)
class SavingsCalcRequest(BaseModel):
    initial_deposit:float=Field(ge=0,le=1_000_000_000,allow_inf_nan=False)
    monthly_contribution:float=Field(ge=0,le=1_000_000_000,allow_inf_nan=False)
    annual_rate:float=Field(ge=0,le=100,allow_inf_nan=False)
    months:int=Field(gt=0,le=600)
class HistoryTurn(BaseModel):
    role:str=Field(pattern='^(user|assistant)$')
    content:str=Field(min_length=1,max_length=1500)
    @field_validator('content')
    @classmethod
    def nonblank(cls,value):
        if not value.strip():raise ValueError('Enter message text.')
        return value
class ChatRequest(BaseModel):
    model_config=ConfigDict(extra='forbid')
    question:str=Field(min_length=1,max_length=1500)
    session_id:str|None=None
    history:list[HistoryTurn]=Field(default_factory=list,max_length=10)
    share_with_provider:StrictBool=False
    answer_scope:Literal['documents','general']='documents'

def external_answer(question, evidence=()):
    if not settings.groq_chat_enabled:
        raise HTTPException(503, {'code': 'assistant_not_configured', 'message': 'External synthesis is disabled.'})
    try:
        # Never forward client history or private snippets into a general answer.
        return generate_answer(api_key=settings.groq_api_key.get_secret_value() if settings.groq_api_key else None,
                               model=settings.groq_model,history=[],question=question,evidence=evidence)
    except GroqServiceError as error:
        messages = {
            'not_configured': 'External synthesis is not configured. Contact the operator or use local sources.',
            'authentication_failed': 'The AI provider rejected its backend configuration. Contact the operator or use local sources.',
            'rate_limited': 'The AI provider is busy. Wait before retrying, or use local sources.',
            'model_unavailable': 'The configured AI model is unavailable. Contact the operator or use local sources.',
            'timeout': 'The AI provider did not respond in time. Retry, or use local sources.'}
        raise HTTPException(504 if error.code=='timeout' else 503,
                            {'code':'assistant_'+error.code,'message':messages.get(error.code,'The AI provider is unavailable. Retry, or use local sources.')}) from None

@router.get('/chat/status')
def assistant_status(identity=Depends(optional_identity),db:Session=Depends(get_db)):
    available = eligible_sources(db, identity)
    provider_ready = bool(settings.groq_chat_enabled and settings.groq_api_key and settings.groq_api_key.get_secret_value().strip())
    result = {'available_sources': available, 'retrieval_ready': available > 0,
              'external_synthesis_configured': provider_ready, 'provider_probe_performed': False}
    if identity and identity.role == 'admin':
        result['awaiting_review'] = db.scalar(select(func.count()).select_from(DocumentVersion).join(Document).where(
            DocumentVersion.status == 'review', Document.deleted_at.is_(None), Document.archived.is_(False), Document.is_kyc.is_(False))) or 0
        result['provider_configuration'] = ('disabled' if not settings.groq_chat_enabled else 'missing_key' if not provider_ready else 'configured_not_live_verified')
    return result

@router.get('/products')
def list_products(q:str='',category:str='',db:Session=Depends(get_db)):
    from app.services.publication import public_catalog
    return {'source':'sqlite_educational_catalog','items':public_catalog(db,'product',q,category)}

@router.get('/products/{item_id}')
def product_detail(item_id:str,db:Session=Depends(get_db)):
    from app.services.publication import public_catalog
    row=next((row for row in public_catalog(db,'product') if row['id']==item_id),None)
    if not row:raise HTTPException(404,'Published product not found.')
    related=[fee for fee in public_catalog(db,'fee') if fee['id'] in row.get('related_fee_ids',[])]
    return {**row,'related_fees':related}

@router.get('/fees')
def list_fees(q:str='',category:str='',db:Session=Depends(get_db)):
    from app.services.publication import public_catalog
    return {'source':'sqlite_educational_tariff','items':public_catalog(db,'fee',q,category)}
@router.post('/calculators/loan')
def calculate_loan(payload:LoanCalcRequest):return loan(payload.principal,payload.annual_rate,payload.months)
@router.post('/calculators/savings')
def calculate_savings(payload:SavingsCalcRequest):return savings(payload.initial_deposit,payload.monthly_contribution,payload.annual_rate,payload.months)
class SavedCalculation(BaseModel):
    model_config=ConfigDict(extra='forbid')
    kind:str=Field(pattern='^(loan|savings)$')
    inputs:dict
@router.post('/simulations',status_code=201)
def save_simulation(payload:SavedCalculation,identity=Depends(require_customer),db:Session=Depends(get_db)):
    try:
        if payload.kind=='loan':
            values=LoanCalcRequest.model_validate(payload.inputs);result=calculate_loan(values)
        else:
            values=SavingsCalcRequest.model_validate(payload.inputs);result=calculate_savings(values)
    except ValidationError:
        raise HTTPException(422,'Invalid calculation inputs.') from None
    write_lock(db,identity)
    row=Simulation(owner_id=identity.user_id,kind=payload.kind,inputs=values.model_dump(),result=result);db.add(row);db.flush()
    audit(db,identity.user_id,'simulation_saved',row.id);db.commit();return {'id':row.id,'result':result}

@router.post('/chat/ask')
def ask_assistant(payload:ChatRequest,request:Request,identity=Depends(optional_identity),db:Session=Depends(get_db)):
    if not payload.question.strip():raise HTTPException(422,'Enter a question.')
    if payload.session_id:
        conversation=db.get(Conversation,payload.session_id)
        if not identity or not conversation or conversation.owner_id!=identity.user_id:raise HTTPException(404,'Conversation not found.')
    check_rate(db,request,identity)
    consume_attempt(db,request,identity)
    if payload.answer_scope == 'general' and not payload.share_with_provider:
        raise HTTPException(422, 'General education requires consent to send your current question to Groq.')
    matches=retrieve(db,identity,payload.question) if payload.answer_scope == 'documents' else []
    citations=[citation(chunk,version,document) for chunk,version,document in matches]
    mode='documents' if matches else 'unavailable';status='approved_sources' if matches else 'knowledge_unavailable'
    reason = None
    if payload.answer_scope == 'general':
        specific = re.search(r'\b(?:sewa|bankwise|(?:your|our|this|my)\s+(?:bank|account|balance|fees?|rates?|loan))\b', payload.question, re.I)
        if specific:
            reason='approved_sources_required'
            answer='General education cannot verify institution-specific policies or private account information. Use Approved documents for published bank information, or your account workspace for your own simulated records.'
        else:
            answer=external_answer(payload.question)
            mode='groq_general';status='general_education'
    elif matches:
        extracts=[document.title+(', page '+str(chunk.page) if chunk.page else ', '+chunk.reference)+': '+chunk.content for chunk,version,document in matches]
        answer=' '.join(chunk.content.strip() for chunk,version,document in matches)
        provider_configured=bool(settings.groq_chat_enabled and settings.groq_api_key and settings.groq_api_key.get_secret_value().strip())
        public_sources=all(source['classification']=='PUBLIC' for source in citations)
        # PUBLIC sources were explicitly approved for visitor access. Their
        # question and excerpts can be synthesized without a second per-question
        # confirmation. Non-public scopes still require the signed-in admin's opt-in.
        if provider_configured and (public_sources or payload.share_with_provider):
            # Refresh authorization immediately before external processing. No
            # unapproved or RESTRICTED content may reach the provider.
            db.rollback()
            if identity:
                current=authenticated_user(request,db)
                if current!=identity:raise HTTPException(409,'Account access changed. Retry the question.')
            for source in citations:
                version=db.get(DocumentVersion,source['version_id']);chunk=db.get(DocumentChunk,source['chunk_id'])
                if not version or not chunk or chunk.version_id!=version.id or chunk.content!=source['snippet'] or version.text_sha256!=source['text_sha256'] or not can_read_version(db,identity,version,published_only=True):
                    raise HTTPException(409,'Source access changed. Retry the question.')
            try:
                answer=external_answer(payload.question, extracts)
                mode='groq_documents'
            except HTTPException:
                # Keep valid, permission-filtered evidence available when the
                # optional provider is unreachable. This is a quoted-source
                # response, not a fabricated successful model completion.
                answer=' '.join(chunk.content.strip() for chunk,version,document in matches)
                mode='documents'
                reason='provider_unavailable_local_sources'
    else:
        reason = 'no_accessible_sources' if not eligible_sources(db, identity) else 'no_matching_sources'
        answer = ('No approved, published documents are available for your access level yet. Ask an administrator to review the knowledge library. No policy, fee or banking requirement has been inferred.'
                  if reason == 'no_accessible_sources' else
                  'The approved documents available to you do not contain a matching answer. Try a more specific question or submit an enquiry. No policy, fee or banking requirement has been inferred.')
    write_lock(db,identity);check_rate(db,request,identity)
    for source in citations:
        version=db.get(DocumentVersion,source['version_id'])
        chunk=db.get(DocumentChunk,source['chunk_id'])
        if not version or not chunk or chunk.version_id!=version.id or chunk.content!=source['snippet'] or not can_read_version(db,identity,version,published_only=True) or version.text_sha256!=source['text_sha256']:raise HTTPException(409,'Source access changed; retry.')
    question,receipt=record(db,request,identity,payload.question,status,citations)
    conversation=None
    if identity:
        conversation=db.get(Conversation,payload.session_id) if payload.session_id else None
        if payload.session_id and (not conversation or conversation.owner_id!=identity.user_id):raise HTTPException(404,'Conversation not found.')
        if not conversation:
            conversation=Conversation(owner_id=identity.user_id,title=payload.question.strip()[:120]);db.add(conversation);db.flush()
        position=db.scalar(select(func.max(Message.position)).where(Message.conversation_id==conversation.id)) or 0
        db.add(Message(conversation_id=conversation.id,sender='user',content=payload.question,position=position+1))
        db.add(Message(conversation_id=conversation.id,sender='assistant',content=answer,mode=mode,citations=citations,position=position+2))
    audit(db,identity.user_id if identity else None,'chat_answered',question.id,mode=mode);db.commit()
    return {'mode':mode,'status':status,'reason':reason,'answer':answer,'citations':display_citations(db,identity,citations),'session_id':conversation.id if conversation else None,
            'question_id':question.id,'feedback_receipt':receipt,'compliance_note':'Educational information only; not a financial offer or lending decision.'}

class FeedbackInput(BaseModel):
    model_config=ConfigDict(extra='forbid')
    question_id:str=Field(min_length=1,max_length=36)
    feedback_receipt:str=Field(default='',max_length=128)
    rating:str=Field(pattern='^(helpful|unhelpful)$')
    note:str=Field(default='',max_length=1000)

@router.post('/chat/feedback')
def feedback(payload:FeedbackInput,identity=Depends(optional_identity),db:Session=Depends(get_db)):
    write_lock(db,identity);question=db.get(AIQuestion,payload.question_id)
    owner=bool(question and identity and question.user_id==identity.user_id)
    public_receipt=bool(question and question.user_id is None and hmac.compare_digest(question.receipt_hash,hashlib.sha256(payload.feedback_receipt.encode()).hexdigest()))
    if not question or not (owner or public_receipt):raise HTTPException(404,'Question not found.')
    question.feedback=payload.rating;question.feedback_note=payload.note
    db.commit();return {'message':'Feedback saved.'}

@router.post('/public/chat/ask')
def public_question(payload:ChatRequest,request:Request,db:Session=Depends(get_db)):
    return ask_assistant(payload,request,None,db)
