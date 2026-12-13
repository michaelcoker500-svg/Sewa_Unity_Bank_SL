"""Explicit --live test: real Groq, disposable SQLite/files and synthetic source.

Never publishes originals or accesses the active application database.
"""
import argparse
import json
import logging
import os
from pathlib import Path
import secrets
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def run():
    with tempfile.TemporaryDirectory(prefix='bankwise-live-rag-') as temporary:
        directory = Path(temporary)
        os.environ['BANKWISE_DATABASE_PATH'] = str(directory / 'verification.sqlite3')
        os.environ['BANKWISE_DOCUMENTS_PATH'] = str(directory / 'private-files')
        sys.path.insert(0, str(ROOT / 'backend'))
        from app.core.config import settings
        assert settings.groq_chat_enabled and settings.groq_api_key and settings.groq_api_key.get_secret_value().strip()
        from app.main import app
        from app.database.connection import engine, SessionLocal
        from app.models.banking import User
        from app.core.security import hash_password
        from fastapi.testclient import TestClient
        assert Path(engine.url.database).resolve().is_relative_to(directory.resolve())
        password = secrets.token_urlsafe(32)
        try:
            with TestClient(app, headers={'X-Requested-With': 'BankWise'}) as visitor:
                with SessionLocal() as db:
                    for role in ('staff', 'admin'):
                        db.add(User(email=role+'@live-rag.test',name='Synthetic '+role,role=role,password_hash=hash_password(password)))
                    db.commit()
                with TestClient(app, headers={'X-Requested-With': 'BankWise'}) as staff, TestClient(app, headers={'X-Requested-With': 'BankWise'}) as reviewer:
                    for client, role in ((staff,'staff'),(reviewer,'admin')):
                        assert client.post('/api/auth/login', json={'email':role+'@live-rag.test','password':password}).status_code == 200
                    source = b'This educational banking simulation uses fictional balances. It does not accept real deposits or transfer real money.'
                    uploaded = staff.post('/api/documents',data={'title':'Disposable educational verification source','classification':'PUBLIC'},files={'file':('educational-verification.txt',source,'text/plain')})
                    assert uploaded.status_code == 201
                    document = uploaded.json()
                    path = '/api/documents/versions/'+document['id']+'/review'
                    assert reviewer.post(path,json={'action':'approve'}).status_code == 200
                    assert reviewer.post(path,json={'action':'publish'}).status_code == 200
                    response = visitor.post('/api/public/chat/ask',json={'question':'Does this educational simulation transfer real money?','share_with_provider':True})
                    if response.status_code != 200:
                        return {'status':'BLOCKED','scope':'disposable SQLite; real provider','http_status':response.status_code,'provider_error_code':response.json().get('detail',{}).get('code','unavailable')}
                    result = response.json()
                    assert result['mode'] == 'groq_documents' and result['answer'].strip()
                    assert result['citations'] and all(c['version_id']==document['id'] and c['page']==1 and c['classification']=='PUBLIC' for c in result['citations'])
                    assert result['citations'][0]['documentName'] == 'Disposable educational verification source'
                    return {'status':'VERIFIED','scope':'real Groq via actual public FastAPI assistant route, disposable SQLite/source only',
                            'mode':result['mode'],'nonempty_provider_answer':True,'citations_with_actual_title_and_page':True,
                            'independent_review_via_api':True,'active_database_or_originals_modified':False}
        finally:
            engine.dispose()


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    args=parser.parse_args()
    logging.disable(logging.CRITICAL)
    if not args.live:
        print('NOT TESTED: use --live to authorize a real provider request with a disposable synthetic public source.')
        raise SystemExit(0)
    try:
        result=run()
    except Exception as error:
        result={'status':'BLOCKED','error_category':type(error).__name__,'credentials_or_provider_details_displayed':False}
    print(json.dumps(result,indent=2))
    (ROOT/'history/LIVE_GROQ_RAG_EVIDENCE.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    raise SystemExit(0 if result['status']=='VERIFIED' else 2)
