"""Import the actual six owner-supplied documents, never substitute seed content."""
import argparse
import asyncio
import hashlib
import io
import json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi import UploadFile
from sqlalchemy import select
from app.api.documents import upload
from app.core.config import settings
from app.core.security import Identity
from app.database.connection import SessionLocal
from app.database.initialize import initialize_database
from app.models.banking import Document, DocumentVersion, User

async def run(folder):
    files=sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in ('.pdf','.docx','.txt'))
    if len(files)!=6:raise SystemExit(f'Expected exactly six supplied documents; found {len(files)}. Nothing was imported.')
    for path in files:
        if not 0<path.stat().st_size<=20*1024*1024:raise SystemExit('Each original must be 1 byte to 20 MB. Nothing was imported.')
    email=input('Existing active administrator email (local operator import): ').strip().lower()
    initialize_database()
    with SessionLocal() as db:
        user=db.scalar(select(User).where(User.email==email,User.role=='admin',User.active.is_(True)))
        if not user:raise SystemExit('An active local administrator is required. No document was imported.')
        identity=Identity(user.id,user.role)
    records=[]
    for path in files:
        raw=path.read_bytes();digest=hashlib.sha256(raw).hexdigest()
        with SessionLocal() as db:
            existing=db.scalar(select(DocumentVersion).join(Document).where(DocumentVersion.sha256==digest,Document.category=='Initial training',Document.deleted_at.is_(None)))
            if existing:
                doc=db.get(Document,existing.document_id)
                result={'id':existing.id,'document_id':doc.id,'title':doc.title,'status':existing.status,'processing_status':existing.processing_status}
            else:
                result=await upload(file=UploadFile(filename=path.name,file=io.BytesIO(raw)),title='',classification='RESTRICTED',description='Owner-supplied initial training source. Publication and access require administrator review.',category='Initial training',document_id='',identity=identity,db=db)
            records.append({'original_filename':path.name,'original_source_path':str(path.resolve()),'sha256':digest,'document_id':result['document_id'],'version_id':result['id'],'title':result['title'],'processing_status':result['processing_status'],'publication_status':result['status']})
    output=Path(settings.documents_path)/'initial_training_manifest.json'
    output.write_text(json.dumps({'expected_count':6,'sources':records},indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Six originals registered; processing results are in the private manifest. No source was automatically published.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description='Trusted local import of exactly six original training files. No automatic publication.')
    parser.add_argument('folder',type=Path)
    arguments=parser.parse_args()
    if not arguments.folder.is_dir():raise SystemExit('The supplied source folder does not exist.')
    asyncio.run(run(arguments.folder))
