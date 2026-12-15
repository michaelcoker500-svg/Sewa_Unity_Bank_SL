"""Private library management; public access is a separate, scope-filtered route."""
import hashlib
import re
import time
from pathlib import Path
from typing import Literal
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, Query
from fastapi.responses import FileResponse
from pydantic import Field, StrictBool
from sqlalchemy import func, select, delete
from sqlalchemy.orm import Session
from app.core.security import authenticated_user, optional_identity, require_admin, require_staff
from app.core.config import settings
from app.database.connection import get_db
from app.documents.local_storage import storage_path
from app.documents.processing import extract_document
from app.documents.library import replace_chunks, citation
from app.models.banking import AuditEvent, Document, DocumentChunk, DocumentPermission, DocumentVersion, User, identifier
from app.services.publication import setting, put_setting
from app.services.local import audit, can_read_version, write_lock
from app.api.auth import Input

router=APIRouter(prefix='/api',tags=['document library'])
SCOPES=('PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED')

def download_enabled(db,doc):
    # No permission record is never interpreted as public file authorization.
    return bool(setting(db,'document-policy:'+doc.id).get('public_download',False))

def serialize(db,row,administration=False):
    doc=db.get(Document,row.document_id)
    result=dict(id=row.id,document_id=doc.id,title=doc.title,name=row.filename,original_filename=row.filename,
                classification=doc.classification,description=doc.description,category=doc.category,
                archived=doc.archived,retrieval_enabled=doc.retrieval_enabled,revision=doc.revision,
                size=row.size,sha256=row.sha256,status=row.status,processing_status=row.processing_status,
                processing_error=row.processing_error,page_count=row.page_count,version=row.version,
                chunk_count=db.scalar(select(func.count()).select_from(DocumentChunk).where(DocumentChunk.version_id==row.id)),
                createdAt=row.created_at,created_at=row.created_at,uploaded_by=row.uploaded_by,
                public_download=download_enabled(db,doc),mime_type=row.mime_type)
    event=db.scalar(select(AuditEvent).where(AuditEvent.target==row.id,AuditEvent.action=='document_publish').order_by(AuditEvent.created_at.desc()))
    result['published_at']=event.created_at if event else None
    if administration:
        uploader=db.get(User,row.uploaded_by);reviewer=db.get(User,row.reviewed_by) if row.reviewed_by else None
        decision=db.scalar(select(AuditEvent).where(AuditEvent.target==row.id,AuditEvent.action.in_(['document_approve','document_reject'])).order_by(AuditEvent.created_at.desc())) if row.reviewed_by else None
        result.update(uploader_name=uploader.name if uploader else 'Unavailable',reviewer_name=reviewer.name if reviewer else None,
                      reviewed_by=row.reviewed_by,reviewed_at=decision.created_at if decision else None,review_notes=decision.details.get('notes','') if decision else '')
    return result

def list_documents(db,identity):
    rows=db.scalars(select(DocumentVersion).join(Document).where(Document.deleted_at.is_(None),Document.is_kyc.is_(False)).order_by(DocumentVersion.created_at.desc()).limit(1000)).all()
    items=[]
    for row in rows:
        doc=db.get(Document,row.document_id)
        admin=bool(identity and identity.role=='admin')
        owner=bool(identity and identity.user_id in (row.uploaded_by,doc.owner_id))
        if not admin and not can_read_version(db,identity,row):continue
        item=serialize(db,row,admin)
        item['can_download']=bool(admin or owner or doc.classification!='PUBLIC' or download_enabled(db,doc))
        if not item['can_download']:
            item.pop('original_filename',None);item.pop('name',None)
        if not identity:
            item={key:item[key] for key in ('id','document_id','title','original_filename','description','category','version','page_count','mime_type','size','published_at','created_at','public_download','can_download') if key in item}
        items.append(item)
    return {'items':items[:1000]}

@router.get('/documents')
def listing(identity=Depends(authenticated_user),db:Session=Depends(get_db)):return list_documents(db,identity)

@router.get('/public/documents')
def public_listing(db:Session=Depends(get_db)):return list_documents(db,None)

@router.post('/documents',status_code=201)
async def upload(file:UploadFile=File(...),title:str=Form(''),classification:str=Form('RESTRICTED'),
                 description:str=Form(''),category:str=Form('General'),document_id:str=Form(''),identity=Depends(require_staff),db:Session=Depends(get_db)):
    classification=classification.upper()
    if classification not in SCOPES or (settings.admin_only_mode and classification in ('CUSTOMER','STAFF')):raise HTTPException(422,'Choose a supported audience. Customer and staff account access is disabled.')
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
        put_setting(db,'document-policy:'+doc.id,{'public_download':False})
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
    permitted=[]
    for row in rows:
        if identity.role!='admin' and not can_read_version(db,identity,row):continue
        item=serialize(db,row,identity.role=='admin')
        item['can_download']=bool(identity.role=='admin' or identity.user_id in (row.uploaded_by,document.owner_id) or document.classification!='PUBLIC' or download_enabled(db,document))
        if not item['can_download']:item.pop('original_filename',None);item.pop('name',None)
        permitted.append(item)
    if not permitted:raise HTTPException(404,'Document not found.')
    return {'items':permitted}

def download_file(db,identity,version_id):
    write_lock(db,identity)
    version=db.get(DocumentVersion,version_id)
    if not version or not can_read_version(db,identity,version):raise HTTPException(404,'Document not found.')
    doc=db.get(Document,version.document_id)
    if doc.classification=='PUBLIC' and not download_enabled(db,doc) and (not identity or (identity.role!='admin' and identity.user_id not in (version.uploaded_by,doc.owner_id))):
        raise HTTPException(404,'Document not found.')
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
    notes:str=Field(default='',max_length=2000)
    expected_revision:int|None=Field(default=None,ge=1)

@router.post('/documents/versions/{version_id}/review')
def review(version_id:str,payload:ReviewInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);version=db.get(DocumentVersion,version_id)
    if not version:raise HTTPException(404,'Version not found.')
    doc=db.get(Document,version.document_id)
    if doc.deleted_at or doc.is_kyc:raise HTTPException(404,'Document not found.')
    if payload.expected_revision is not None and payload.expected_revision!=doc.revision:raise HTTPException(409,'Document changed. Reload before reviewing.')
    previous_status=version.status
    action=payload.action
    if action in ('approve','reject'):
        if version.status!='review' or doc.archived:raise HTTPException(409,'Only active versions awaiting review may be reviewed.')
        if action=='approve' and version.processing_status!='ready':raise HTTPException(409,'Successful processing is required before approval.')
        version.status='approved' if action=='approve' else 'rejected';version.reviewed_by=identity.user_id
    elif action=='publish':
        if doc.classification=='RESTRICTED':raise HTTPException(409,'Choose a permitted assistant audience before publishing. RESTRICTED sources never enter ordinary retrieval.')
        if version.status!='approved' or version.processing_status!='ready' or doc.archived:raise HTTPException(409,'Publishing requires an active, approved, successfully processed version.')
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
    if action=='publish' and doc.classification=='PUBLIC':
        from app.services.notifications import emit
        emit(db,'document','New public knowledge published: '+doc.title,source_id=version.id)
    doc.revision+=1
    audit(db,identity.user_id,'document_'+action,version.id,document_id=doc.id,previous_status=previous_status,status=version.status,
          previous_audience=doc.classification,audience=doc.classification,document_revision=doc.revision,notes=payload.notes)
    db.commit();return serialize(db,version,True)

class MetadataInput(Input):
    expected_revision:int=Field(ge=1)
    title:str=Field(min_length=1,max_length=200)
    description:str=Field(default='',max_length=3000)
    category:str=Field(default='General',min_length=1,max_length=100)
    classification:Literal['PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED']
    retrieval_enabled:StrictBool=True
    archived:StrictBool=False
    permitted_user_ids:list[str]=Field(default_factory=list,max_length=100)
    public_download:StrictBool|None=None
    confirm_audience_change:StrictBool=False
    notes:str=Field(default='',max_length=2000)

@router.get('/documents/{document_id}/permissions')
def permissions(document_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[row.user_id for row in db.scalars(select(DocumentPermission).where(DocumentPermission.document_id==document_id))]}

@router.patch('/documents/{document_id}')
def metadata(document_id:str,payload:MetadataInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    write_lock(db,identity,admin=True);doc=db.get(Document,document_id)
    if not doc or doc.deleted_at or doc.is_kyc:raise HTTPException(404,'Document not found.')
    if settings.admin_only_mode and payload.classification in ('CUSTOMER','STAFF'):
        raise HTTPException(422,'Customer and staff audiences are disabled. Choose PUBLIC, ADMIN or RESTRICTED.')
    if doc.revision!=payload.expected_revision:raise HTTPException(409,'Document changed; reload first.')
    for user_id in set(payload.permitted_user_ids):
        user=db.get(User,user_id)
        if not user or not user.active:raise HTTPException(422,'Every permission must reference an active account.')
    scope_changed=doc.classification!=payload.classification
    previous_audience=doc.classification
    if scope_changed and db.scalar(select(DocumentVersion.id).where(DocumentVersion.document_id==doc.id,DocumentVersion.status=='published')) and not payload.confirm_audience_change:
        raise HTTPException(409,'Confirm the audience change. Published versions will be withdrawn for fresh approval.')
    previous_download=download_enabled(db,doc)
    if payload.public_download is not None:
        put_setting(db,'document-policy:'+doc.id,{'public_download':bool(payload.public_download and payload.classification=='PUBLIC')})
    download_changed=payload.public_download is not None and previous_download!=bool(payload.public_download and payload.classification=='PUBLIC')
    for key in ('title','description','category','classification','retrieval_enabled','archived'):setattr(doc,key,getattr(payload,key))
    if scope_changed or download_changed or doc.archived:
        for version in db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==doc.id)):
            if version.status in ('published','approved'):version.status='review' if not doc.archived else 'retired';version.reviewed_by=None
    db.execute(delete(DocumentPermission).where(DocumentPermission.document_id==doc.id))
    for user_id in set(payload.permitted_user_ids):db.add(DocumentPermission(document_id=doc.id,user_id=user_id))
    doc.revision+=1;audit(db,identity.user_id,'document_metadata_changed',doc.id,previous_audience=previous_audience,audience=doc.classification,
                          classification=doc.classification,public_download=download_enabled(db,doc),document_revision=doc.revision,notes=payload.notes)
    db.commit();return {'id':doc.id,'revision':doc.revision}

@router.get('/documents/{document_id}/audit')
def document_audit(document_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):
    if not db.get(Document,document_id):raise HTTPException(404,'Document not found.')
    versions=select(DocumentVersion.id).where(DocumentVersion.document_id==document_id)
    rows=db.scalars(select(AuditEvent).where((AuditEvent.target==document_id)|(AuditEvent.target.in_(versions))).order_by(AuditEvent.created_at.desc()).limit(200)).all()
    return {'items':[dict(id=r.id,action=r.action,actor_id=r.actor_id,actor_name=(user.name if (user:=db.get(User,r.actor_id)) else 'Local operator'),created_at=r.created_at,details=r.details) for r in rows]}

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
def inspect_chunks(version_id:str,identity=Depends(require_admin),db:Session=Depends(get_db),limit:int=Query(default=1000,ge=1,le=1000),offset:int=Query(default=0,ge=0)):
    version=db.get(DocumentVersion,version_id)
    if not version:raise HTTPException(404,'Version not found.')
    doc=db.get(Document,version.document_id)
    if not doc or doc.is_kyc or doc.deleted_at:raise HTTPException(404,'Document not found.')
    # Direct local callers use the default Query objects: retain their existing
    # full-verification contract, while HTTP previews request bounded pages.
    limit=limit if isinstance(limit,int) else 1000
    offset=offset if isinstance(offset,int) else 0
    total=db.scalar(select(func.count()).select_from(DocumentChunk).where(DocumentChunk.version_id==version_id))
    return {'items':[{**citation(chunk,version,doc),'text':chunk.content} for chunk in db.scalars(select(DocumentChunk).where(DocumentChunk.version_id==version_id).order_by(DocumentChunk.sequence).offset(offset).limit(limit))], 'total':total,'offset':offset,'limit':limit}
