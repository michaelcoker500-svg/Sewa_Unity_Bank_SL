"""Document persistence, idempotent indexing and permission-filtered FTS5 search."""
import hashlib
from sqlalchemy import and_, or_, select, text, table, column, func
from app.models.banking import Document, DocumentChunk, DocumentPermission, DocumentVersion
from app.documents.processing import text_hash
import time

def replace_chunks(db, version, result):
    # Caller holds BEGIN IMMEDIATE. Index and metadata change in the same transaction.
    db.execute(text('DELETE FROM document_search WHERE chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:version)'),{'version':version.id})
    for row in db.scalars(select(DocumentChunk).where(DocumentChunk.version_id==version.id)).all():db.delete(row)
    db.flush()
    version.extracted_text=result.text
    version.text_sha256=text_hash(result.text)
    version.processing_status=result.status
    version.processing_error=result.error
    version.page_count=result.page_count
    version.processed_at=int(time.time())
    for chunk in result.chunks:
        row=DocumentChunk(version_id=version.id,sequence=chunk.sequence,page=chunk.page,page_end=chunk.page_end,
                          section_heading=chunk.heading,reference=chunk.reference,content=chunk.text,start=chunk.start,end=chunk.end)
        db.add(row);db.flush()
        db.execute(text('INSERT INTO document_search(chunk_id,content) VALUES (:id,:content)'),{'id':row.id,'content':chunk.heading+'\n'+chunk.text})

def scope_condition(identity):
    if identity and identity.role=='admin':return Document.classification.in_(['PUBLIC','CUSTOMER','STAFF','ADMIN'])
    scopes=['PUBLIC']
    if identity:scopes.append('CUSTOMER')
    if identity and identity.role=='staff':scopes.append('STAFF')
    permitted=Document.classification.in_(scopes)
    return permitted


def eligible_sources(db, identity):
    """Only answer-eligible versions; never count or reveal another scope's drafts."""
    return db.scalar(select(func.count()).select_from(DocumentVersion).join(Document).where(
        DocumentVersion.status == 'published', DocumentVersion.processing_status == 'ready',
        Document.archived.is_(False), Document.deleted_at.is_(None), Document.is_kyc.is_(False),
        Document.retrieval_enabled.is_(True), scope_condition(identity))) or 0

def retrieve(db, identity, question, limit=6):
    import re
    words=list(dict.fromkeys(re.findall(r'[^\W_]{3,}',question.lower(),re.UNICODE)))
    broad_request=bool(re.search(r'\b(all|every|list|documents?|sources?|library|knowledge|approved|aprove|available)\b',question,re.I))
    if broad_request:
        # An overview query should return one opening chunk per permitted source,
        # so a misspelling or the word "all" does not produce a false no-source answer.
        first_chunk=(select(DocumentChunk.version_id.label('version_id'),
                             func.min(DocumentChunk.sequence).label('sequence'))
                     .group_by(DocumentChunk.version_id).subquery())
        return db.execute(select(DocumentChunk,DocumentVersion,Document)
            .select_from(DocumentChunk).join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id)
            .join(Document,Document.id==DocumentVersion.document_id)
            .join(first_chunk,and_(first_chunk.c.version_id==DocumentChunk.version_id,
                                   first_chunk.c.sequence==DocumentChunk.sequence))
            .where(DocumentVersion.status=='published',
                   DocumentVersion.processing_status=='ready',Document.archived.is_(False),
                   Document.deleted_at.is_(None),Document.is_kyc.is_(False),
                   Document.retrieval_enabled.is_(True),scope_condition(identity))
            .order_by(Document.title).limit(min(max(limit,1),6))).all()
    words=[word for word in words if word not in {'the','and','what','how','are','does','for','can','with','this','about','please','explain','document'}][:20]
    if not words:return []
    match=' OR '.join('"'+word.replace('"','""')+'"' for word in words)
    # Scope filtering occurs in SQLite before content is returned or a model is called.
    search=table('document_search',column('chunk_id'),column('rank'))
    query=(select(DocumentChunk,DocumentVersion,Document).select_from(DocumentChunk)
           .join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id)
           .join(Document,Document.id==DocumentVersion.document_id)
           .join(search,search.c.chunk_id==DocumentChunk.id)
           .where(DocumentVersion.status=='published',DocumentVersion.processing_status=='ready',
                  Document.archived.is_(False),Document.deleted_at.is_(None),Document.is_kyc.is_(False),
                  Document.retrieval_enabled.is_(True),scope_condition(identity),text('document_search MATCH :query'))
           .order_by(search.c.rank).limit(limit))
    return db.execute(query,{'query':match}).all()


def citation(chunk,version,document):
    return dict(chunk_id=chunk.id,sequence=chunk.sequence,version_id=version.id,document_id=document.id,
                documentName=document.title,document_title=document.title,original_filename=version.filename,
                page=chunk.page,page_end=chunk.page_end,section=chunk.section_heading or chunk.reference,
                section_heading=chunk.section_heading,reference=chunk.reference,snippet=chunk.content,
                classification=document.classification,publication_status=version.status,version=version.version,
                processing_status=version.processing_status,text_sha256=version.text_sha256)
