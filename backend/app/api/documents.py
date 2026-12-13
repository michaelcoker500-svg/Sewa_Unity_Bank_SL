"""Private library management; public access is a separate, scope-filtered route."""
import hashlib
import re
import time
from pathlib import Path
from typing import Literal
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import Field, StrictBool
from sqlalchemy import func, select, delete
from sqlalchemy.orm import Session
from app.core.security import authenticated_user, optional_identity, require_admin, require_staff
from app.database.connection import get_db
from app.documents.local_storage import storage_path
from app.documents.processing import extract_document
from app.documents.library import replace_chunks, citation
from app.models.banking import Document, DocumentChunk, DocumentPermission, DocumentVersion, User, identifier
from app.services.local import audit, can_read_version, write_lock
from app.api.auth import Input

router=APIRouter(prefix='/api',tags=['document library'])
SCOPES=('PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED')

def serialize(db,row):
    doc=db.get(Document,row.document_id)
    return dict(id=row.id,document_id=doc.id,title=doc.title,name=row.filename,original_filename=row.filename,
                classification=doc.classification,description=doc.description,category=doc.category,
                archived=doc.archived,retrieval_enabled=doc.retrieval_enabled,revision=doc.revision,
                size=row.size,sha256=row.sha256,status=row.status,processing_status=row.processing_status,
                processing_error=row.processing_error,page_count=row.page_count,version=row.version,
                chunk_count=db.scalar(select(func.count()).select_from(DocumentChunk).where(DocumentChunk.version_id==row.id)),
                createdAt=row.created_at,created_at=row.created_at,uploaded_by=row.uploaded_by)

def list_documents(db,identity):
    rows=db.scalars(select(DocumentVersion).join(Document).where(Document.deleted_at.is_(None),Document.is_kyc.is_(False)).order_by(DocumentVersion.created_at.desc()).limit(1000)).all()
    return {'items':[serialize(db,r) for r in rows if (identity and identity.role=='admin') or can_read_version(db,identity,r)][:100]}

@router.get('/documents')
def listing(identity=Depends(authenticated_user),db:Session=Depends(get_db)):return list_documents(db,identity)

@router.get('/public/documents')
def public_listing(db:Session=Depends(get_db)):return list_documents(db,None)

@router.post('/documents',status_code=201)
async def upload(file:UploadFile=File(...),title:str=Form(''),classification:str=Form('RESTRICTED'),
                 description:str=Form(''),category:str=Form('General'),document_id:str=Form(''),identity=Depends(require_staff),db:Session=Depends(get_db)):
    classification=classification.upper()
    if classification not in SCOPES:raise HTTPException(422,'Choose a supported access classification. KYC processing is not enabled.')
    if classification=='ADMIN' and identity.role!='admin':raise HTTPException(403,'Administrator permission required.')
    filename=re.sub(r'[\x00-\x1f\x7f]','',Path(file.filename or 'document').name)[:255]
    if not filename.lower().endswith(('.pdf','.docx','.txt')):raise HTTPException(422,'Use PDF, DOCX or UTF-8 TXT. Convert legacy DOC files to DOCX locally.')
    data=await file.read(20*1024*1024+1)
    if not data or len(data)>20*1024*1024:raise HTTPException(422,'File must contain data and be at most 20 MB.')
    if filename.lower().endswith('.pdf') and not data.startswith(b'%PDF-'):raise HTTPException(422,'Invalid PDF signature.')
    result=extract_document(data,filename)
    if filename.lower().endswith(('.txt','.docx')) and result.status=='failed':raise HTTPException(422,'The document is invalid or exceeded safe extraction limits.')
    digest=hashlib.sha256(data).hexdigest()
    write_lock(db,identity)
    if document_id:
        doc=db.get(Document,document_id)
        if not doc or doc.is_kyc or doc.deleted_at or doc.archived or (identity.role!='admin' and doc.owner_id!=identity.user_id):raise HTTPException(404,'Document not found.')
        if doc.classification in ('ADMIN','RESTRICTED') and identity.role!='admin' and doc.owner_id!=identity.user_id:raise HTTPException(403,'Access denied.')
        duplicate=db.scalar(select(DocumentVersion).where(DocumentVersion.document_id==doc.id,DocumentVersion.sha256==digest))
        if duplicate:return serialize(db,duplicate)
    else:
        doc=Document(owner_id=identity.user_id,title=(title.strip() or result.title or Path(filename).stem)[:200],
                     classification=classification,description=description[:3000],category=category[:100])
        db.add(doc);db.flush()
    number=(db.scalar(select(func.max(DocumentVersion.version)).where(DocumentVersion.document_id==doc.id)) or 0)+1
    key=identifier()+'.bin';path=storage_path(key)
    version=DocumentVersion(document_id=doc.id,version=number,filename=filename,storage_key=key,
                            mime_type='application/pdf' if filename.lower().endswith('.pdf') else 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' if filename.lower().endswith('.docx') else 'text/plain',
                            size=len(data),sha256=digest,uploaded_by=identity.user_id)
    created=False
    try:
        with path.open('xb') as output:created=True;output.write(data)
        db.add(version);db.flush();replace_chunks(db,version,result)
        audit(db,identity.user_id,'document_uploaded',version.id,classification=doc.classification)
        db.commit()
    except Exception:
        db.rollback()
        if created and path.exists():path.unlink()
        raise
    return serialize(db,version)

@router.get('/documents/{document_id}/versions')
def versions(document_id:str,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    document=db.get(Document,document_id)
    if not document or document.is_kyc or document.deleted_at:raise HTTPException(404,'Document not found.')
    rows=db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==document_id).order_by(DocumentVersion.version.desc())).all()
    permitted=[serialize(db,r) for r in rows if identity.role=='admin' or can_read_version(db,identity,r)]
    if not permitted:raise HTTPException(404,'Document not found.')
    return {'items':permitted}

def download_file(db,identity,version_id):
    write_lock(db,identity)
    version=db.get(DocumentVersion,version_id)
    if not version or not can_read_version(db,identity,version):raise HTTPException(404,'Document not found.')
    path=storage_path(version.storage_key)
    if not path.is_file():raise HTTPException(404,'Stored file is unavailable.')
    audit(db,identity.user_id if identity else None,'document_downloaded',version.id);db.commit()
    return FileResponse(path,media_type=version.mime_type,filename=version.filename,headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})

@router.get('/documents/versions/{version_id}/download')
def download(version_id:str,identity=Depends(authenticated_user),db:Session=Depends(get_db)):return download_file(db,identity,version_id)

@router.get('/public/documents/versions/{version_id}/download')
def public_download(version_id:str,db:Session=Depends(get_db)):return download_file(db,None,version_id)

class ReviewInput(Input):
    action:Literal['approve','reject','publish','retire','unpublish','archive','reprocess']

@router.post('/documents/versions/{version_id}/review')
def review(version_id:str,payload:ReviewInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);version=db.get(DocumentVersion,version_id)
    if not version:raise HTTPException(404,'Version not found.')
    doc=db.get(Document,version.document_id)
    if doc.deleted_at or doc.is_kyc:raise HTTPException(404,'Document not found.')
    action=payload.action
    if action in ('approve','reject'):
        if version.uploaded_by==identity.user_id:raise HTTPException(403,'An administrator cannot review their own upload.')
        if version.status!='review' or doc.archived:raise HTTPException(409,'Only active versions awaiting review may be reviewed.')
        version.status='approved' if action=='approve' else 'rejected';version.reviewed_by=identity.user_id
    elif action=='publish':
        if version.status!='approved' or version.processing_status!='ready' or doc.archived:raise HTTPException(409,'Publishing requires an active, approved, successfully processed version.')
        if version.uploaded_by==identity.user_id:raise HTTPException(403,'An uploader cannot publish their own version.')
        for previous in db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==version.document_id,DocumentVersion.status=='published')).all():previous.status='retired'
        version.status='published'
    elif action=='archive':
        doc.archived=True
        for previous in db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==doc.id)).all():previous.status='retired'
    elif action=='reprocess':
        path=storage_path(version.storage_key)
        if not path.is_file():raise HTTPException(409,'Stored original is unavailable.')
        raw=path.read_bytes()
        if hashlib.sha256(raw).hexdigest()!=version.sha256:raise HTTPException(409,'Original integrity mismatch. Upload a new version.')
        result=extract_document(raw,version.filename)
        replace_chunks(db,version,result);version.status='review';version.reviewed_by=None
    else:
        if version.status not in ('approved','published'):raise HTTPException(409,'Only approved or published versions may be unpublished.')
        version.status='retired'
    doc.revision+=1
    audit(db,identity.user_id,'document_'+action,version.id);db.commit();return serialize(db,version)

class MetadataInput(Input):
    expected_revision:int=Field(ge=1)
    title:str=Field(min_length=1,max_length=200)
    description:str=Field(default='',max_length=3000)
    category:str=Field(default='General',min_length=1,max_length=100)
    classification:Literal['PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED']
    retrieval_enabled:StrictBool=True
    archived:StrictBool=False
    permitted_user_ids:list[str]=Field(default_factory=list,max_length=100)

@router.get('/documents/{document_id}/permissions')
def permissions(document_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[row.user_id for row in db.scalars(select(DocumentPermission).where(DocumentPermission.document_id==document_id))]}

@router.patch('/documents/{document_id}')
def metadata(document_id:str,payload:MetadataInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);doc=db.get(Document,document_id)
    if not doc or doc.deleted_at or doc.is_kyc:raise HTTPException(404,'Document not found.')
    if doc.revision!=payload.expected_revision:raise HTTPException(409,'Document changed; reload first.')
    for user_id in set(payload.permitted_user_ids):
        user=db.get(User,user_id)
        if not user or not user.active:raise HTTPException(422,'Every permission must reference an active account.')
    scope_changed=doc.classification!=payload.classification
    for key in ('title','description','category','classification','retrieval_enabled','archived'):setattr(doc,key,getattr(payload,key))
    if scope_changed or doc.archived:
        for version in db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==doc.id)):
            if version.status in ('published','approved'):version.status='review' if not doc.archived else 'retired';version.reviewed_by=None
    db.execute(delete(DocumentPermission).where(DocumentPermission.document_id==doc.id))
    for user_id in set(payload.permitted_user_ids):db.add(DocumentPermission(document_id=doc.id,user_id=user_id))
    doc.revision+=1;audit(db,identity.user_id,'document_metadata_changed',doc.id,classification=doc.classification)
    db.commit();return {'id':doc.id,'revision':doc.revision}

class RemoveInput(Input):
    confirmation:str=Field(min_length=1,max_length=200)

@router.delete('/documents/{document_id}')
def remove(document_id:str,payload:RemoveInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);doc=db.get(Document,document_id)
    if not doc or not doc.archived or doc.title!=payload.confirmation:raise HTTPException(409,'Archive the document and confirm its exact title first.')
    doc.deleted_at=int(time.time());doc.retrieval_enabled=False
    audit(db,identity.user_id,'document_removed_from_library',doc.id);db.commit()
    return {'message':'Removed from the library. The original remains private for audit retention; it is unavailable to retrieval and downloads.'}

@router.get('/documents/versions/{version_id}/chunks')
def inspect_chunks(version_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    version=db.get(DocumentVersion,version_id)
    if not version:raise HTTPException(404,'Version not found.')
    doc=db.get(Document,version.document_id)
    if not doc or doc.is_kyc or doc.deleted_at:raise HTTPException(404,'Document not found.')
    return {'items':[{**citation(chunk,version,doc),'text':chunk.content} for chunk in db.scalars(select(DocumentChunk).where(DocumentChunk.version_id==version_id).order_by(DocumentChunk.sequence))]}
