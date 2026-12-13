"""Verify actual originals in disposable SQLite; NEVER publish or alter them."""
import asyncio
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sys
import tempfile

def main():
    root=Path(__file__).resolve().parents[1]
    originals=sorted((root/'docs').glob('*.pdf'))
    if len(originals)!=6:raise SystemExit(f'Expected six original PDFs; found {len(originals)}. No replacement is created.')
    with tempfile.TemporaryDirectory(prefix='bankwise-original-verification-') as temporary:
        os.environ['BANKWISE_DATABASE_PATH']=str(Path(temporary)/'verification.sqlite3')
        os.environ['BANKWISE_DOCUMENTS_PATH']=str(Path(temporary)/'private')
        os.environ['BANKWISE_GROQ_CHAT_ENABLED']='false'
        sys.path.insert(0,str(root/'backend'))
        from fastapi import UploadFile
        from sqlalchemy import select,text
        from app.api.documents import upload
        from app.core.security import Identity,hash_password
        from app.database.connection import engine,SessionLocal
        from app.database.initialize import initialize_database
        from app.documents.library import retrieve
        from app.documents.local_storage import storage_path
        from app.models.banking import Document,DocumentChunk,DocumentVersion,User
        initialize_database()
        identities={}
        with SessionLocal() as db:
            for role in ('customer','staff','admin'):
                fixture=User(email='verification-'+role+'@test.invalid',name='Disposable verification fixture',role=role,password_hash=hash_password('Synthetic-verification-only1'))
                db.add(fixture);db.flush();identities[role]=Identity(fixture.id,fixture.role)
            db.commit()
        records=[]
        async def verify():
            for original in originals:
                raw=original.read_bytes();digest=hashlib.sha256(raw).hexdigest()
                with SessionLocal() as db:
                    result=await upload(file=UploadFile(filename=original.name,file=io.BytesIO(raw)),title='',classification='RESTRICTED',description='Actual source verified in a disposable database; not published.',category='Initial training verification',document_id='',identity=identities['admin'],db=db)
                    version=db.get(DocumentVersion,result['id']);document=db.get(Document,result['document_id'])
                    chunks=db.scalars(select(DocumentChunk).where(DocumentChunk.version_id==version.id).order_by(DocumentChunk.sequence)).all()
                    assert storage_path(version.storage_key).read_bytes()==raw
                    assert hashlib.sha256(original.read_bytes()).hexdigest()==digest
                    assert version.processing_status=='ready' and version.extracted_text and chunks
                    pages=version.extracted_text.split('\n\f\n')
                    assert len(pages)==version.page_count
                    assert [chunk.sequence for chunk in chunks]==list(range(1,len(chunks)+1))
                    assert all(chunk.page and chunk.content==pages[chunk.page-1][chunk.start:chunk.end] for chunk in chunks)
                    indexed=db.scalar(text('SELECT count(*) FROM document_search WHERE chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:id)'),{'id':version.id})
                    assert indexed==len(chunks)
                    term=next(word for word in re.findall(r'[A-Za-z]{4,}',chunks[0].content) if word.lower() not in {'this','that','with','from'})
                    searchable=db.scalar(text('SELECT count(*) FROM document_search WHERE document_search MATCH :term AND chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:id)'),{'term':'"'+term+'"','id':version.id})>0
                    assert searchable
                    # Drafts must be excluded from every answer scope, including admin.
                    for identity in (None,identities['customer'],identities['staff'],identities['admin']):assert retrieve(db,identity,term)==[]
                    assert version.status=='review' and document.classification=='RESTRICTED'
                    records.append({'filename':original.name,'title':document.title,'sha256':digest,'exists':True,'file_type':'PDF','size':len(raw),
                                    'extraction_status':version.processing_status,'processing_error':version.processing_error,'page_count':version.page_count,
                                    'text_characters':len(version.extracted_text),'chunk_count':len(chunks),'chunks_with_headings':sum(bool(chunk.section_heading) for chunk in chunks),
                                    'page_references_valid':True,'sqlite_text_storage_verified':True,'private_original_copy_verified':True,'fts_indexed_chunks':indexed,'maintenance_search_verified':searchable,
                                    'classification':'RESTRICTED (disposable verification database only)','publication':'review / NOT PUBLISHED',
                                    'public_customer_staff_admin_draft_retrieval_counts':[0,0,0,0],'active_library_registration':'NOT PERFORMED: requires actual administrator setup/import',
                                    'actual_document_approved_answer':'BLOCKED: owner approval/publication has not been performed'})
                    print('VERIFIED',original.name,'pages='+str(version.page_count),'chunks='+str(len(chunks)),'unpublished')
        try:asyncio.run(verify())
        finally:engine.dispose()
    (root/'BANKWISE_RAG_SOURCE_MANIFEST.json').write_text(json.dumps({'verification_scope':'Actual six originals; real parser, SQLite, private-copy and FTS tests in disposable local storage. No source was published. No active users or database were created.','source_count':len(records),'sources':records},indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('PASS: six original files preserved, copied privately, extracted, stored, indexed and excluded from every draft retrieval scope. Disposable database removed.')

if __name__=='__main__':main()
