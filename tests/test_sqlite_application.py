"""Real FastAPI/SQLite integration in disposable files; no external services."""
import os
from pathlib import Path
import sys
import tempfile
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

TEMP = tempfile.TemporaryDirectory(prefix='bankwise-test-')
os.environ['BANKWISE_DATABASE_PATH'] = str(Path(TEMP.name) / 'test.sqlite3')
os.environ['BANKWISE_DOCUMENTS_PATH'] = str(Path(TEMP.name) / 'files')
os.environ['BANKWISE_GROQ_CHAT_ENABLED'] = 'false'
os.environ['BANKWISE_ADMIN_ONLY_MODE'] = 'false'
os.environ['BANKWISE_GROQ_API_KEY'] = 'synthetic-offline-test-key'
os.environ['BANKWISE_GROQ_MODEL'] = 'synthetic-offline-model'
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from fastapi.testclient import TestClient
from sqlalchemy import select, text, event, func
from app.main import app
from app.database.connection import Base, engine, SessionLocal
from app.database.initialize import initialize_database
from app.models.banking import User, Account, LoginSession, AuditEvent, DocumentVersion
from app.core.security import COOKIE, hash_password
from app.core.config import settings

PASSWORD = 'Synthetic-Only-Password1'
HEADERS = {'X-Requested-With': 'BankWise'}

class SQLiteApplicationTests(unittest.TestCase):
    @classmethod
    def tearDownClass(cls):
        engine.dispose()
        TEMP.cleanup()

    def setUp(self):
        # This engine was constructed above with an owned disposable path.
        self.assertTrue(Path(engine.url.database).is_relative_to(TEMP.name))
        with engine.begin() as connection: connection.exec_driver_sql('DROP TABLE IF EXISTS document_search')
        Base.metadata.drop_all(engine)
        initialize_database()
        with SessionLocal() as db:
            for role in ('admin', 'staff', 'customer'):
                user = User(email=role+'@test.invalid', name=role, role=role, password_hash=hash_password(PASSWORD))
                db.add(user); db.flush()
                db.add(Account(owner_id=user.id))
            db.commit()
        self.client = self.login('customer')
        self.addCleanup(self.client.close)

    def login(self, role):
        client = TestClient(app, headers=HEADERS)
        self.assertEqual(client.post('/api/auth/login', json={'email':role+'@test.invalid','password':PASSWORD}).status_code, 200)
        return client

    def user(self, role):
        with SessionLocal() as db: return db.scalar(select(User).where(User.email==role+'@test.invalid')).id

    def test_health_and_public_endpoints(self):
        with TestClient(app) as client:
            self.assertEqual(client.get('/api/health').json()['database_type'], 'sqlite')
            self.assertEqual(client.get('/api/products').status_code, 200)
            self.assertEqual(client.get('/api/fees').status_code, 200)
            self.assertEqual(client.get('/api/accounts').status_code, 401)

    def test_admin_only_signin_registration_and_account_management(self):
        settings.admin_only_mode=True
        try:
            with self.login('admin') as admin:
                self.assertEqual(admin.post('/api/admin/users',json={'name':'Second Admin','email':'second-admin@test.invalid','password':PASSWORD,'role':'customer'}).status_code,422)
                created=admin.post('/api/admin/users',json={'name':'Second Admin','email':'second-admin@test.invalid','password':PASSWORD})
                self.assertEqual(created.status_code,201);self.assertEqual(created.json()['role'],'admin')
                listed=admin.get('/api/admin/users').json()['items']
                self.assertTrue(listed)
                self.assertTrue(all(row['role']=='admin' for row in listed))
                self.assertEqual(admin.delete('/api/admin/users/'+self.user('admin')).status_code,409)
                self.assertEqual(admin.delete('/api/admin/users/'+created.json()['id']).status_code,200)
                self.assertEqual(admin.get('/api/admin/users/'+created.json()['id']).status_code,405)
            self.assertEqual(self.client.get('/api/auth/me').status_code,403)
            self.assertEqual(self.client.post('/api/auth/login',json={'email':'customer@test.invalid','password':PASSWORD}).status_code,401)
            self.assertEqual(self.client.post('/api/auth/login',json={'email':'staff@test.invalid','password':PASSWORD}).status_code,401)
            self.assertEqual(self.client.post('/api/auth/register/customer',json={'name':'New','email':'new@test.invalid','password':PASSWORD}).status_code,404)
            self.assertEqual(self.client.post('/api/auth/register/staff',json={'name':'New','email':'new@test.invalid','password':PASSWORD,'invitation_token':'x'*32}).status_code,404)
            self.assertEqual(self.client.post('/api/admin/users',json={'name':'No session','email':'no-session@test.invalid','password':PASSWORD}).status_code,403)
        finally:
            settings.admin_only_mode=False

    def test_account_removal_revokes_access_but_preserves_linked_records(self):
        customer_id=self.user('customer')
        with SessionLocal() as db: account_id=db.scalar(select(Account.id).where(Account.owner_id==customer_id))
        with self.login('admin') as admin:
            response=admin.delete('/api/admin/users/'+customer_id)
            self.assertEqual(response.status_code,200)
        with SessionLocal() as db:
            user=db.get(User,customer_id)
            self.assertFalse(user.active)
            self.assertIsNotNone(db.get(Account,account_id))
            self.assertEqual(db.scalar(select(func.count()).select_from(LoginSession).where(LoginSession.user_id==customer_id)),0)

    def test_faq_category_persistence_publication_and_stale_edits(self):
        values = dict(slug='education-test', kind='faq', title='Is this a real bank account?',
                      body='No. This application is an educational simulation.', category='Educational use', published=False)
        self.assertEqual(self.client.post('/api/admin/content', json=values).status_code, 403)
        with self.login('admin') as admin, TestClient(app) as visitor:
            created = admin.post('/api/admin/content', json=values)
            self.assertEqual(created.status_code, 201)
            row = created.json()
            self.assertEqual(row['category'], 'Educational use')
            self.assertEqual(visitor.get('/api/public/content').json()['items'], [])
            self.assertEqual(admin.get('/api/admin/content').json()['items'][0]['category'], 'Educational use')
            path = '/api/admin/content/' + row['id']
            edited = admin.put(path, json={**values, 'published': True, 'expected_revision': row['revision']})
            self.assertEqual(edited.status_code, 200)
            self.assertEqual(visitor.get('/api/public/content').json()['items'][0]['category'], 'Educational use')
            self.assertEqual(admin.put(path, json={**values, 'category': 'Wrong', 'expected_revision': row['revision']}).status_code, 409)
            self.assertEqual(visitor.get('/api/public/content').json()['items'][0]['category'], 'Educational use')
            self.assertEqual(admin.put(path, json={**values, 'expected_revision': edited.json()['revision']}).status_code, 200)
            self.assertEqual(visitor.get('/api/public/content').json()['items'], [])

    def test_registration_is_disabled(self):
        with TestClient(app, headers=HEADERS) as client:
            values = {'name':'New', 'email':'new@test.invalid','password':PASSWORD}
            self.assertEqual(client.post('/api/auth/register',json=values).status_code,404)
            self.assertEqual(client.post('/api/auth/register/customer',json=values).status_code,404)
            with SessionLocal() as db:self.assertIsNone(db.scalar(select(User).where(User.email=='new@test.invalid')))

    def test_password_and_session_are_hashed(self):
        with SessionLocal() as db:
            user = db.get(User,self.user('customer'))
            self.assertNotEqual(user.password_hash,PASSWORD)
            raw = self.client.cookies.get(COOKIE)
            self.assertIsNone(db.get(LoginSession,raw))
            self.assertIn('HttpOnly', self.client.post('/api/auth/refresh',json={}).headers['set-cookie'])

    def test_session_restore_refresh_and_logout(self):
        old = self.client.cookies.get(COOKIE)
        self.assertEqual(self.client.get('/api/auth/me').status_code,200)
        self.assertEqual(self.client.post('/api/auth/refresh',json={}).status_code,200)
        with TestClient(app, headers=HEADERS, cookies={COOKIE:old}) as other:
            self.assertEqual(other.get('/api/auth/me').status_code,401)
        self.assertEqual(self.client.post('/api/auth/logout',json={}).status_code,200)
        self.assertEqual(self.client.get('/api/auth/me').status_code,401)

    def test_backend_restart_requires_sign_in_again(self):
        from app.core import security
        self.assertEqual(self.client.get('/api/auth/me').status_code,200)
        cookie_header=self.client.post('/api/auth/refresh',json={}).headers['set-cookie'].lower()
        self.assertNotIn('max-age=',cookie_header)
        previous=security.RUNTIME_ID
        try:
            security.RUNTIME_ID='new-backend-run'
            self.assertEqual(self.client.get('/api/auth/me').status_code,401)
            security.RUNTIME_ID=previous
            self.assertEqual(self.client.get('/api/auth/me').status_code,200)
        finally:
            security.RUNTIME_ID=previous

    def test_expired_and_disabled_sessions(self):
        with SessionLocal() as db:
            for session in db.scalars(select(LoginSession)): session.expires_at=1
            db.commit()
        self.assertEqual(self.client.get('/api/auth/me').status_code,401)
        with self.login('customer') as client:
            with SessionLocal() as db:
                db.get(User,self.user('customer')).active=False; db.commit()
            self.assertEqual(client.get('/api/auth/me').status_code,401)

    def test_login_rate_limit(self):
        with TestClient(app) as client:
            for _ in range(5):
                self.assertEqual(client.post('/api/auth/login',json={'email':'absent@test.invalid','password':'wrong'}).status_code,401)
            self.assertEqual(client.post('/api/auth/login',json={'email':'absent@test.invalid','password':'wrong'}).status_code,429)

    def test_browser_csrf_controls(self):
        self.assertEqual(self.client.patch('/api/profile',json={'name':'x'},headers={'Origin':'https://untrusted.invalid'}).status_code,403)
        with TestClient(app,cookies=dict(self.client.cookies)) as client:
            self.assertEqual(client.patch('/api/profile',json={'name':'x'}).status_code,403)

    def test_role_matrix(self):
        for role in ('customer','staff','admin'):
            with self.login(role) as client:
                self.assertEqual(client.get('/api/admin/users').status_code,200 if role=='admin' else 403)
                self.assertEqual(client.get('/api/staff/dashboard').status_code,403 if role=='customer' else 200)

    def test_profile_cannot_escalate_or_claim_identity(self):
        self.assertEqual(self.client.patch('/api/profile',json={'name':'x','role':'admin'}).status_code,422)
        self.assertEqual(self.client.patch('/api/profile',json={'name':'x','user_id':self.user('admin')}).status_code,422)
        self.assertEqual(self.client.patch('/api/profile',json={'name':'Updated','phone':'123'}).json()['name'],'Updated')

    def test_password_change_revokes_other_sessions(self):
        with self.login('customer') as other:
            values={'current_password':PASSWORD,'new_password':PASSWORD+'2'}
            self.assertEqual(self.client.post('/api/auth/password',json={**values,'current_password':'bad'}).status_code,403)
            self.assertEqual(self.client.post('/api/auth/password',json=values).status_code,200)
            self.assertEqual(other.get('/api/auth/me').status_code,401)
            self.assertEqual(self.client.get('/api/auth/me').status_code,200)

    def test_ledger_persists_and_is_owner_scoped(self):
        account=self.client.get('/api/accounts').json()['items'][0]['id']
        path='/api/accounts/'+account+'/transactions'
        self.assertEqual(self.client.post(path,json={'kind':'deposit','amount':'100.25'}).status_code,201)
        self.assertEqual(self.client.post(path,json={'kind':'withdrawal','amount':'100.26'}).status_code,409)
        self.assertEqual(self.client.post(path,json={'kind':'withdrawal','amount':'0.25'}).json()['balance'],100)
        self.assertEqual(self.client.get('/api/accounts').json()['items'][0]['balance'],100)
        with self.login('staff') as other:
            self.assertEqual(other.post(path,json={'kind':'deposit','amount':1}).status_code,404)
            self.assertEqual(other.get('/api/transactions').json()['items'],[])

    def test_concurrent_withdrawals_cannot_overdraw(self):
        account=self.client.get('/api/accounts').json()['items'][0]['id']; path='/api/accounts/'+account+'/transactions'
        self.client.post(path,json={'kind':'deposit','amount':100})
        cookie=dict(self.client.cookies)
        def withdraw(_):
            with TestClient(app,headers=HEADERS,cookies=cookie) as client:
                return client.post(path,json={'kind':'withdrawal','amount':80}).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(withdraw,range(2))),[201,409])
        self.assertEqual(self.client.get('/api/accounts').json()['items'][0]['balance'],20)

    def test_last_admin_and_stale_role_change(self):
        with self.login('admin') as admin:
            path='/api/admin/users/'+self.user('admin')
            self.assertEqual(admin.patch(path,json={'expected_role':'admin','role':'staff'}).status_code,422)
            self.assertEqual(admin.patch(path,json={'expected_role':'admin','expected_active':True,'active':False}).status_code,409)
            target='/api/admin/users/'+self.user('customer')
            self.assertEqual(admin.patch(target,json={'expected_role':'admin','expected_active':True,'active':False}).status_code,404)
            self.assertEqual(self.client.get('/api/auth/me').status_code,200)

    def test_concurrent_role_replacement_expected_role(self):
        with self.login('admin') as admin:
            second=admin.post('/api/admin/users',json={'email':'second@test.invalid','name':'Second','password':PASSWORD}).json()
            cookies=dict(admin.cookies)
        path='/api/admin/users/'+second['id']
        def replace(_):
            with TestClient(app,headers=HEADERS,cookies=cookies) as client:
                return client.patch(path,json={'expected_role':'admin','expected_active':True,'active':False}).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(replace,range(2))),[200,409])

    def test_audit_failure_rolls_back_role_change(self):
        def fail(*_args): raise RuntimeError('synthetic audit failure')
        with self.login('admin') as admin:
            event.listen(AuditEvent,'before_insert',fail)
            try:
                with self.assertRaises(Exception):
                    admin.delete('/api/admin/users/'+self.user('customer'))
            finally: event.remove(AuditEvent,'before_insert',fail)
        with SessionLocal() as db:self.assertTrue(db.get(User,self.user('customer')).active)

    def test_simulation_authoritative_calculation(self):
        values={'kind':'loan','inputs':{'principal':1200,'annual_rate':0,'months':12}}
        self.assertEqual(self.client.post('/api/simulations',json={**values,'result':{'monthly_payment':1}}).status_code,422)
        self.assertEqual(self.client.post('/api/simulations',json=values).json()['result']['monthly_payment'],100)
        self.assertEqual(len(self.client.get('/api/simulations').json()['items']),1)
        with self.login('staff') as other: self.assertEqual(other.get('/api/simulations').json()['items'],[])

    def test_support_notifications_and_ownership(self):
        result=self.client.post('/api/support',json={'subject':'Help','body':'A simulation question'})
        self.assertEqual(result.status_code,201); case=result.json()['id']
        with self.login('staff') as staff:
            self.assertEqual(staff.post('/api/support/'+case+'/replies',json={'body':'Answered'}).status_code,201)
        self.assertEqual(len(self.client.get('/api/support/'+case+'/replies').json()['items']),1)
        self.assertEqual(self.client.patch('/api/support/'+case,json={'status':'closed'}).status_code,403)
        with TestClient(app,headers=HEADERS) as other:
            self.assertEqual(other.post('/api/auth/register',json={'email':'other@test.invalid','password':PASSWORD,'name':'Other'}).status_code,404)
            self.assertEqual(other.get('/api/support/'+case+'/replies').status_code,401)
            self.assertEqual(other.get('/api/support').status_code,401)

    def upload(self, client, classification='customer', document_id='', content=b'Educational savings guidance explains monthly contributions and compound interest.',title='Savings guide'):
        response=client.post('/api/documents',data={'title':title,'classification':classification,'document_id':document_id},
                             files={'file':('guide.txt',content,'text/plain')})
        self.assertEqual(response.status_code,201,response.text)
        return response.json()

    def publish(self, admin, doc):
        path='/api/documents/versions/'+doc['id']+'/review'
        self.assertEqual(admin.post(path,json={'action':'approve'}).status_code,200)
        self.assertEqual(admin.post(path,json={'action':'publish'}).status_code,200)

    def test_document_workflow_and_citations_revoked_on_retirement(self):
        with self.login('staff') as staff, self.login('admin') as admin:
            doc=self.upload(staff)
            self.assertEqual(self.client.get('/api/documents').json()['items'],[])
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)
            self.publish(admin,doc)
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,200)
            answer=self.client.post('/api/chat/ask',json={'question':'Explain monthly savings contributions'}).json()
            self.assertEqual(answer['mode'],'documents'); self.assertEqual(answer['citations'][0]['version_id'],doc['id'])
            self.assertEqual(answer['citations'][0]['page'],1)
            conversation=answer['session_id']
            admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'retire'})
            history=self.client.get('/api/conversations/'+conversation).json()
            self.assertEqual(history['messages'][-1]['mode'],'revoked')
            self.assertEqual(history['messages'][-1]['citations'],[])

    def test_internal_document_never_retrieved_by_customer(self):
        with self.login('staff') as staff, self.login('admin') as admin:
            doc=self.upload(staff,'staff');self.publish(admin,doc)
            answer=self.client.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()
            self.assertEqual(answer['mode'],'unavailable');self.assertEqual(answer['citations'],[])
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)
            self.assertEqual(staff.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()['mode'],'documents')

    def test_separation_of_review_and_upload(self):
        with self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            doc=self.upload(admin,'PUBLIC')
            self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'approve'}).status_code,200)
            self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'publish'}).status_code,200)
            answer=visitor.post('/api/public/chat/ask',json={'question':'tell me about all the aprove doc'})
            self.assertEqual(answer.status_code,200)
            self.assertEqual(answer.json()['mode'],'documents')
            self.assertEqual(answer.json()['citations'][0]['documentName'],'Savings guide')
        self.assertEqual(self.client.post('/api/documents',data={'title':'x'},files={'file':('x.txt',b'hello')}).status_code,403)

    def test_upload_rejects_kyc_invalid_pdf_and_executable(self):
        with self.login('staff') as staff:
            for filename,content,classification in [('a.txt',b'private','kyc'),('a.pdf',b'not PDF','customer'),('a.exe',b'bad','customer')]:
                self.assertEqual(staff.post('/api/documents',data={'classification':classification},files={'file':(filename,content)}).status_code,422)

    def test_versions_retire_prior_publication(self):
        with self.login('staff') as staff,self.login('admin') as admin:
            first=self.upload(staff);self.publish(admin,first)
            second=self.upload(staff,document_id=first['document_id'],content=b'Updated educational savings guidance explains compound interest.');self.publish(admin,second)
            self.assertEqual(second['version'],2)
            rows=admin.get('/api/documents/'+first['document_id']+'/versions').json()['items']
            self.assertEqual(sum(row['status']=='published' for row in rows),1)

    def test_conversation_ownership_and_no_fake_success(self):
        answer=self.client.post('/api/chat/ask',json={'question':'Hello'}).json()
        self.assertEqual(answer['mode'],'unavailable')
        with self.login('staff') as other:
            self.assertEqual(other.get('/api/conversations/'+answer['session_id']).status_code,404)
            self.assertEqual(other.post('/api/chat/ask',json={'question':'Hi','session_id':answer['session_id']}).status_code,404)
        self.assertEqual(self.client.delete('/api/conversations/'+answer['session_id']).status_code,200)

    def test_admin_catalog_changes_are_persisted(self):
        with self.login('admin') as admin:
            values={'name':'Learning account','category':'Savings','description':'Educational only','interestRate':'User-selected'}
            created=admin.post('/api/admin/products',json=values)
            self.assertEqual(created.status_code,201)
            row=created.json()
            self.assertFalse(any(item['id']==row['id'] for item in self.client.get('/api/products').json()['items']))
            approved=admin.post('/api/admin/products/'+row['id']+'/publication',json={'action':'approve','expected_revision':row['revision']}).json()
            self.assertEqual(admin.post('/api/admin/products/'+row['id']+'/publication',json={'action':'publish','expected_revision':approved['revision']}).status_code,200)
            self.assertEqual(admin.get('/api/admin/audit-logs').status_code,200)
        self.assertTrue(any(row['name']=='Learning account' for row in self.client.get('/api/products').json()['items']))

    def test_sqlite_foreign_keys_enabled(self):
        with engine.connect() as connection:
            self.assertEqual(connection.scalar(text('PRAGMA foreign_keys')),1)
            self.assertEqual(connection.scalar(text('PRAGMA journal_mode')),'wal')

    def test_operator_reset_revokes_sessions_without_default_credentials(self):
        import importlib.util
        spec=importlib.util.spec_from_file_location('bankwise_manage',Path(__file__).resolve().parents[1]/'backend/tools/manage.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        with patch.object(sys,'argv',['manage.py','reset-password']), patch('builtins.input',return_value='customer@test.invalid'), patch.object(module,'getpass',return_value=PASSWORD+'2'), patch('builtins.print'):
            module.main()
        self.assertEqual(self.client.get('/api/auth/me').status_code,401)
        with TestClient(app,headers=HEADERS) as client:
            self.assertEqual(client.post('/api/auth/login',json={'email':'customer@test.invalid','password':PASSWORD+'2'}).status_code,200)

    def test_bootstrap_cannot_replace_existing_administrator(self):
        import importlib.util
        spec=importlib.util.spec_from_file_location('bankwise_manage_existing',Path(__file__).resolve().parents[1]/'backend/tools/manage.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        with patch.object(sys,'argv',['manage.py','create-admin']), patch('builtins.input',side_effect=['new-admin@test.invalid','Administrator']), patch.object(module,'getpass',return_value=PASSWORD), self.assertRaises(SystemExit):
            module.main()
        with SessionLocal() as db:
            self.assertIsNone(db.scalar(select(User).where(User.email=='new-admin@test.invalid')))

    def test_first_admin_bootstrap_succeeds_with_prompted_password(self):
        import importlib.util
        from sqlalchemy import delete
        target=self.user('admin')
        with SessionLocal() as db:
            db.execute(delete(Account).where(Account.owner_id==target));db.execute(delete(User).where(User.id==target));db.commit()
        spec=importlib.util.spec_from_file_location('bankwise_first_admin',Path(__file__).resolve().parents[1]/'backend/tools/manage.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        with patch.object(sys,'argv',['manage.py','create-admin']),patch('builtins.input',side_effect=['bootstrap@test.invalid','Bootstrap fixture']),patch.object(module,'getpass',return_value=PASSWORD),patch('builtins.print'):
            module.main()
        with TestClient(app,headers=HEADERS) as client:
            result=client.post('/api/auth/login',json={'email':'bootstrap@test.invalid','password':PASSWORD})
            self.assertEqual(result.status_code,200);self.assertEqual(result.json()['role'],'admin')

    def test_public_assistant_and_feedback_without_account(self):
        with TestClient(app,headers=HEADERS) as visitor:
            response=visitor.post('/api/public/chat/ask',json={'question':'A topic with no approved source'})
            self.assertEqual(response.status_code,200)
            answer=response.json();self.assertEqual(answer['mode'],'unavailable');self.assertEqual(answer['citations'],[])
            self.assertIsNone(answer['session_id'])
            self.assertEqual(visitor.post('/api/chat/feedback',json={'question_id':answer['question_id'],'rating':'unhelpful','feedback_receipt':'wrong'}).status_code,404)
            self.assertEqual(visitor.post('/api/chat/feedback',json={'question_id':answer['question_id'],'rating':'unhelpful','feedback_receipt':answer['feedback_receipt']}).status_code,200)
        with self.login('admin') as admin:
            rows=admin.get('/api/admin/ai/questions').json()['items'];self.assertEqual(rows[0]['status'],'knowledge_unavailable');self.assertEqual(rows[0]['feedback'],'unhelpful')
        self.assertEqual(self.client.get('/api/admin/ai/questions').status_code,403)

    def test_assistant_status_separates_drafts_from_search_matches(self):
        with self.login('staff') as staff, self.login('admin') as admin, TestClient(app, headers=HEADERS) as visitor:
            doc = self.upload(staff, 'STAFF')
            public_status = visitor.get('/api/chat/status').json()
            self.assertEqual(public_status['available_sources'], 0)
            self.assertNotIn('awaiting_review', public_status)
            self.assertNotIn('provider_configuration', public_status)
            self.assertEqual(admin.get('/api/chat/status').json()['awaiting_review'], 1)
            before = staff.post('/api/chat/ask', json={'question': 'monthly savings contributions'}).json()
            self.assertEqual(before['reason'], 'no_accessible_sources')
            self.assertEqual(before['citations'], [])
            self.publish(admin, doc)
            self.assertEqual(staff.get('/api/chat/status').json()['available_sources'], 1)
            self.assertEqual(self.client.get('/api/chat/status').json()['available_sources'], 0)
            self.assertEqual(visitor.get('/api/chat/status').json()['available_sources'], 0)
            answer = staff.post('/api/chat/ask', json={'question': 'monthly savings contributions'}).json()
            self.assertEqual(answer['mode'], 'documents')
            self.assertEqual(answer['reason'], 'groq_disabled_relevant_extract')
            self.assertIn('Document extract:', answer['answer'])
            miss = staff.post('/api/chat/ask', json={'question': 'azuritequartzplanet'}).json()
            self.assertEqual(miss['reason'], 'no_matching_sources')
            self.assertEqual(miss['citations'], [])
        with TestClient(app, cookies={COOKIE: 'invalid'}) as invalid:
            self.assertEqual(invalid.get('/api/chat/status').status_code, 401)

    def test_assistant_rejects_empty_and_long_questions_and_reports_index_failure(self):
        from app.api import routes
        from sqlalchemy.exc import OperationalError
        for question in ('', '   ', 'x' * 1501):
            self.assertEqual(self.client.post('/api/chat/ask', json={'question': question}).status_code, 422)
        with patch.object(routes, 'retrieve', side_effect=OperationalError('private statement', {}, Exception('private database detail'))):
            result = self.client.post('/api/chat/ask', json={'question': 'loan documents'})
            self.assertEqual(result.status_code, 503)
            self.assertNotIn('private', result.text)

    def test_general_education_requires_consent_and_never_forwards_private_context(self):
        from app.api import routes
        question = 'What is compound interest?'
        values = {'question': question, 'answer_scope': 'general'}
        with patch.object(routes, 'generate_answer') as provider:
            self.assertEqual(self.client.post('/api/chat/ask', json=values).status_code, 422)
            provider.assert_not_called()
        with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes, 'retrieve') as search, patch.object(routes, 'generate_answer', return_value='General education: interest can earn further interest.') as provider:
            answer = self.client.post('/api/chat/ask', json={**values, 'share_with_provider': True, 'history': [{'role': 'assistant', 'content': 'private previous source text'}]}).json()
            self.assertEqual(answer['mode'], 'groq_general')
            self.assertEqual(answer['status'], 'general_education')
            self.assertEqual(answer['citations'], [])
            self.assertEqual(provider.call_args.kwargs['history'], [])
            self.assertEqual(provider.call_args.kwargs['evidence'], ())
            self.assertEqual(provider.call_args.kwargs['question'], question)
            search.assert_not_called()

    def test_general_education_does_not_invent_institution_specific_information(self):
        from app.api import routes
        for question in ('What are Sewa Unity fees?', 'What is my account balance?', 'What are your loan rates?'):
            with patch.object(routes, 'generate_answer') as provider:
                response = self.client.post('/api/chat/ask', json={'question': question, 'answer_scope': 'general', 'share_with_provider': True})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()['mode'], 'unavailable')
                self.assertEqual(response.json()['reason'], 'approved_sources_required')
                self.assertEqual(response.json()['citations'], [])
                provider.assert_not_called()

    def test_general_education_provider_failure_is_not_a_successful_answer(self):
        from app.api import routes
        from app.ai.groq_service import GroqServiceError
        with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes, 'generate_answer', side_effect=GroqServiceError('authentication_failed')):
            result = self.client.post('/api/chat/ask', json={'question': 'What is interest?', 'answer_scope': 'general', 'share_with_provider': True})
            self.assertEqual(result.status_code, 503)
            self.assertEqual(result.json()['detail']['code'], 'assistant_authentication_failed')
            self.assertNotIn('answer', result.json())

    def test_savings_question_retrieval_exact_format_extract_and_suggestions(self):
        from app.api import routes
        from pydantic import SecretStr
        from app.ai.groq_service import answer_word_count, answer_sentence_count
        from app.documents.library import retrieve,relevant_extract
        savings=b'Savings Accounts. Some savings accounts earn interest and provide a way to save money. Minimum balances and monthly maintenance fees vary by account according to each account\'s terms.'
        current=b'Current Accounts. Current accounts support transactions and cheque access. Current-account service fees are described separately.'
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            self.publish(admin,self.upload(staff,'PUBLIC',content=savings))
            self.publish(admin,self.upload(staff,'PUBLIC',content=current,title='Current guide'))
            expected="The approved material says savings accounts earn interest and help customers save money. It states that minimum balances and monthly maintenance fees vary by account according to each account's terms."
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes.settings,'groq_api_key',SecretStr('synthetic-test-key')),patch.object(routes,'generate_answer',return_value=expected) as provider:
                response=visitor.post('/api/public/chat/ask',json={'question':'In 2 sentences summarize savings accounts for me using 30 words.'})
            self.assertEqual(response.status_code,200,response.text)
            body=response.json()
            self.assertEqual(answer_word_count(body['answer']),30)
            self.assertEqual(answer_sentence_count(body['answer']),2)
            self.assertTrue(body['citations'])
            self.assertTrue(all('Savings guide'==source['documentName'] for source in body['citations']))
            evidence=' '.join(provider.call_args.kwargs['evidence']).lower()
            self.assertNotIn('current account',evidence)
            self.assertNotIn('current account',body['answer'].lower())
            self.assertIsInstance(body['suggested_questions'],list)
            self.assertLessEqual(len(body['suggested_questions']),3)
            self.assertTrue(any('minimum balance' in value for value in body['suggested_questions']))
            self.assertTrue(all(value not in body['answer'] for value in body['suggested_questions']))
            source_ids={source['document_id'] for source in body['citations']}
            with SessionLocal() as db:
                for suggestion in body['suggested_questions']:
                    followup=[row for row in retrieve(db,None,suggestion) if row[2].id in source_ids]
                    self.assertTrue(followup)
                    self.assertTrue(any(relevant_extract([row],suggestion) for row in followup))

            fallback=visitor.post('/api/public/chat/ask',json={'question':'Do savings accounts have monthly fees?'}).json()
            self.assertEqual(fallback['mode'],'documents')
            self.assertEqual(fallback['reason'],'groq_disabled_relevant_extract')
            self.assertTrue(fallback['answer'].startswith('Document extract:'))
            self.assertLessEqual(len(fallback['answer']),540)
            self.assertNotIn('current account',fallback['answer'].lower())

            miss=visitor.post('/api/public/chat/ask',json={'question':'What unsupported topic has no source?'}).json()
            self.assertEqual(miss['mode'],'unavailable')
            self.assertEqual(miss['citations'],[])
            self.assertEqual(miss['suggested_questions'],[])

            current_response=visitor.post('/api/public/chat/ask',json={'question':'Explain current accounts.'}).json()
            self.assertTrue(current_response['citations'])
            self.assertTrue(all('Current guide'==source['documentName'] for source in current_response['citations']))
            self.assertNotIn('savings account',current_response['answer'].lower())

            natural=visitor.post('/api/public/chat/ask',json={'question':'Summarize the savings account options available in published BankWise information.'}).json()
            self.assertTrue(natural['citations'])
            self.assertTrue(all('Savings guide'==source['documentName'] for source in natural['citations']))
            inventory=visitor.post('/api/public/chat/ask',json={'question':'Tell me about all the approved documents.'}).json()
            self.assertEqual(inventory['reason'],'approved_document_titles')
            self.assertIn('Savings guide',inventory['answer'])
            self.assertIn('Current guide',inventory['answer'])

    def test_named_handbook_overview_uses_its_sections_and_requested_sentence_count(self):
        from app.api import routes
        from app.documents.library import retrieve,relevant_extract
        from app.ai.groq_service import answer_sentence_count
        from pydantic import SecretStr
        title='Retail Banking Products and Services Handbook'
        content=(b'Retail Banking Products and Services Handbook.\n\n'
                 b'1. Introduction to Retail Banking\nRetail banking provides personal banking products and customer services.\n\n'
                 b'2. Overview of Retail Banking Services\nThis handbook explains the bank\'s product range and the customer journey.\n')
        related=(b'Retail Banking Products and Services Handbook is referenced by the Customer Service Handbook.\n'
                 b'Related documents support account opening and KYC procedures.\n')
        question='Explain in 2 sentences about: Retail Banking Products and Services Handbook'
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            target=self.upload(staff,'PUBLIC',content=content,title=title);self.publish(admin,target)
            other=self.upload(staff,'PUBLIC',content=related,title='Customer Service and Banking Information Handbook');self.publish(admin,other)
            with SessionLocal() as db:
                rows=retrieve(db,None,question)
                self.assertTrue(rows)
                self.assertTrue(all(document.title==title for chunk,version,document in rows))
                self.assertTrue(any('Introduction' in (chunk.section_heading or '') for chunk,version,document in rows))
            answer='The handbook describes retail banking products and customer services. It explains the product range and customer journey.'
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes.settings,'groq_api_key',SecretStr('synthetic-test-key')),patch.object(routes,'generate_answer',return_value=answer) as provider:
                response=visitor.post('/api/public/chat/ask',json={'question':question})
            self.assertEqual(response.status_code,200,response.text)
            self.assertEqual(answer_sentence_count(response.json()['answer']),2)
            self.assertTrue(all(source['documentName']==title for source in response.json()['citations']))
            self.assertNotIn('Customer Service and Banking Information Handbook',' '.join(provider.call_args.kwargs['evidence']))
            sources= response.json()['citations']
            source_ids={source['document_id'] for source in sources}
            self.assertTrue(response.json()['suggested_questions'])
            with SessionLocal() as db:
                for suggestion in response.json()['suggested_questions']:
                    followup=[row for row in retrieve(db,None,suggestion) if row[2].id in source_ids]
                    self.assertTrue(followup)
                    self.assertTrue(any(relevant_extract([row],suggestion) for row in followup))

    def test_heading_only_overview_expands_to_text_and_validates_followups(self):
        from app.api import routes
        from app.documents.library import retrieve,relevant_extract
        from app.ai.groq_service import answer_sentence_count
        from pydantic import SecretStr
        title='SUB-OPS-005 Customer Account Opening and KYC Procedures Manual'
        content=(b'Customer Onboarding Overview\n\n'
                 b'1. Customer Onboarding Overview\n'
                 b'1.1 Purpose of onboarding\n'
                 b'Onboarding is the process by which a person or business becomes a customer. Done\n'
                 b'properly, it protects the customer and the bank.\n'
                 b'1.2 The onboarding stages\n'
                 b'The customer applies, provides identity information, and completes verification.\n')
        question='What does the approved information say about Customer Onboarding Overview?'
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            doc=self.upload(staff,'PUBLIC',content=content,title=title);self.publish(admin,doc)
            with SessionLocal() as db:
                rows=retrieve(db,None,question)
                self.assertTrue(rows)
                extract=' '.join(relevant_extract([row],question) or '' for row in rows)
                self.assertIn('Onboarding is the process',extract)
                self.assertNotEqual(extract,'Document extract: Customer Onboarding Overview')
            answer='Onboarding is how a person or business becomes a customer. The process protects both the customer and the bank.'
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes.settings,'groq_api_key',SecretStr('synthetic-test-key')),patch.object(routes,'generate_answer',return_value=answer):
                response=visitor.post('/api/public/chat/ask',json={'question':question})
            self.assertEqual(response.status_code,200,response.text)
            self.assertEqual(answer_sentence_count(response.json()['answer']),2)
            source_ids={source['document_id'] for source in response.json()['citations']}
            self.assertEqual(source_ids,{doc['document_id']})
            self.assertTrue(response.json()['suggested_questions'])
            with SessionLocal() as db:
                for suggestion in response.json()['suggested_questions']:
                    followup=[row for row in retrieve(db,None,suggestion) if row[2].id in source_ids]
                    self.assertTrue(followup)
                    self.assertTrue(any(relevant_extract([row],suggestion) for row in followup))

    def test_named_original_handbook_overviews_retrieve_their_own_purpose(self):
        from app.documents.library import retrieve,relevant_extract
        from app.core.security import Identity
        titles=(
            ('PUBLIC','SUB-PROD-001 Retail Banking Products and Services Handbook','retail products and account services'),
            ('PUBLIC','SUB-LOAN-002 Personal Loan Policy and Procedures','personal lending and its assessment'),
            ('PUBLIC','SUB-LOAN-003 SME and Commercial Banking Loan Policy','business and commercial lending'),
            ('PUBLIC','SUB-FEE-004 Banking Fees, Charges and Commissions Schedule','banking service charges and commissions'),
            ('ADMIN','SUB-LOAN-006 Loan Repayment, Default and Recovery Policy','loan repayments and fair recovery'),
        )
        with self.login('staff') as staff,self.login('admin') as admin:
            for classification,title,topic in titles:
                uploader=admin if classification=='ADMIN' else staff
                doc=self.upload(uploader,classification,content=(f'Purpose\nThis document explains {topic}. '
                    'It describes the scope and information covered by the document.').encode(),title=title)
                self.publish(admin,doc)
            cross_reference=self.upload(staff,'PUBLIC',content=(
                b'Public loan guidance. Detailed overdue recovery rules are described in '
                b'SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.'),title='Public loan overview')
            self.publish(admin,cross_reference)
            admin_identity=Identity(self.user('admin'),'admin')
            with SessionLocal() as db:
                for classification,title,_ in titles:
                    question=f'Explain in 2 sentences about this {title}'
                    identity=admin_identity if classification=='ADMIN' else None
                    rows=retrieve(db,identity,question)
                    self.assertTrue(rows,title)
                    self.assertEqual({row[2].title for row in rows},{title})
                    passage=relevant_extract(rows,question)
                    self.assertIsNotNone(passage,title)
                    self.assertIn('This document explains',passage,title)
                restricted=titles[-1][1]
                self.assertFalse(retrieve(db,None,f'Explain in 2 sentences about this {restricted}'))

    def test_assistant_missing_key_and_provider_failures_are_sanitized(self):
        from app.api import routes
        from app.ai.groq_service import GroqServiceError
        with self.login('staff') as staff, self.login('admin') as admin:
            self.publish(admin, self.upload(staff, 'PUBLIC'))
        with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes.settings, 'groq_api_key', None):
            self.assertEqual(self.client.get('/api/chat/status').json()['external_synthesis_configured'], False)
            missing = self.client.post('/api/chat/ask', json={'question': 'monthly savings contributions', 'share_with_provider': True})
            self.assertEqual(missing.status_code, 200)
            self.assertEqual(missing.json()['mode'],'documents')
            self.assertTrue(missing.json()['citations'])
        for code in ('authentication_failed', 'rate_limited', 'timeout', 'connection_error', 'provider_error', 'invalid_response'):
            with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes, 'generate_answer', side_effect=GroqServiceError(code)):
                result = self.client.post('/api/chat/ask', json={'question': 'monthly savings contributions', 'share_with_provider': True})
                self.assertEqual(result.status_code, 200)
                self.assertEqual(result.json()['mode'], 'documents')
                self.assertEqual(result.json()['reason'], 'provider_unavailable_local_sources')
                self.assertTrue(result.json()['citations'])

    def test_public_retrieval_excludes_every_internal_classification(self):
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            for scope in ('CUSTOMER','STAFF'):
                doc=self.upload(staff,scope);self.publish(admin,doc)
            restricted=self.upload(staff,'RESTRICTED')
            self.assertEqual(admin.post('/api/documents/versions/'+restricted['id']+'/review',json={'action':'approve'}).status_code,200)
            self.assertEqual(admin.post('/api/documents/versions/'+restricted['id']+'/review',json={'action':'publish'}).status_code,409)
            private=self.upload(admin,'ADMIN')
            # An independent administrator reviews administrator-only material.
            with SessionLocal() as db:
                second=User(email='reviewer@test.invalid',name='Reviewer',role='admin',password_hash=hash_password(PASSWORD));db.add(second);db.commit()
            with TestClient(app,headers=HEADERS) as reviewer:
                reviewer.post('/api/auth/login',json={'email':'reviewer@test.invalid','password':PASSWORD});self.publish(reviewer,private)
            result=visitor.post('/api/public/chat/ask',json={'question':'monthly savings contributions'}).json()
            self.assertEqual(result['citations'],[])
            self.assertEqual(visitor.get('/api/public/documents').json()['items'],[])
            self.assertEqual(admin.post('/api/public/chat/ask',json={'question':'monthly savings contributions'}).json()['citations'],[])
            self.assertEqual(visitor.get('/api/public/documents/versions/'+private['id']+'/download').status_code,404)

    def test_public_answer_has_real_citations_and_authorized_download(self):
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            doc=self.upload(staff,'PUBLIC')
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json={'title':doc['title'],'classification':'PUBLIC','expected_revision':doc['revision'],'public_download':True}).status_code,200)
            self.publish(admin,doc)
            answer=visitor.post('/api/public/chat/ask',json={'question':'monthly savings contributions'}).json()
            self.assertEqual(answer['mode'],'documents')
            source=answer['citations'][0]
            self.assertEqual(source['version_id'],doc['id']);self.assertEqual(source['classification'],'PUBLIC')
            self.assertEqual(source['original_filename'],'guide.txt');self.assertEqual(source['page'],1)
            self.assertIn(source['snippet'],answer['answer'])
            self.assertEqual(visitor.get('/api/public/documents/versions/'+doc['id']+'/download').content,b'Educational savings guidance explains monthly contributions and compound interest.')

    def test_internal_to_public_requires_fresh_approval(self):
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            doc=self.upload(staff,'STAFF');self.publish(admin,doc)
            current=next(row for row in admin.get('/api/documents').json()['items'] if row['id']==doc['id'])
            values={'expected_revision':current['revision'],'title':current['title'],'classification':'PUBLIC','confirm_audience_change':True,'public_download':True}
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            self.assertEqual(visitor.get('/api/public/documents').json()['items'],[])
            path='/api/documents/versions/'+doc['id']+'/review'
            self.assertEqual(admin.post(path,json={'action':'publish'}).status_code,409)
            self.publish(admin,doc)
            self.assertEqual(len(visitor.get('/api/public/documents').json()['items']),1)
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,409)

    def test_admin_edit_access_loads_accounts_permissions_and_saves_audience(self):
        with self.login('admin') as admin:
            doc=self.upload(admin,'RESTRICTED')
            users=admin.get('/api/admin/users')
            permissions=admin.get('/api/documents/'+doc['document_id']+'/permissions')
            self.assertEqual(users.status_code,200)
            self.assertEqual(permissions.status_code,200)
            self.assertEqual(permissions.json()['items'],[])
            values={'expected_revision':doc['revision'],'title':doc['title'],'description':'','category':'General',
                    'classification':'PUBLIC','retrieval_enabled':True,'archived':False,'permitted_user_ids':[],
                    'public_download':False,'confirm_audience_change':False,'notes':'Synthetic test'}
            saved=admin.patch('/api/documents/'+doc['document_id'],json=values)
            self.assertEqual(saved.status_code,200)
            listing=admin.get('/api/documents').json()['items']
            self.assertEqual(next(row for row in listing if row['id']==doc['id'])['classification'],'PUBLIC')

    def test_restricted_grants_allow_original_access_but_never_assistant_retrieval(self):
        # Legacy already-published RESTRICTED rows must also be excluded by the query.
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff,'RESTRICTED')
            with SessionLocal() as db:
                row=db.get(DocumentVersion,doc['id']);row.status='published';row.reviewed_by=self.user('admin');db.commit()
            current=next(row for row in admin.get('/api/documents').json()['items'] if row['id']==doc['id'])
            values={'expected_revision':current['revision'],'title':current['title'],'classification':'RESTRICTED','permitted_user_ids':[self.user('customer')]}
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            for client in (self.client,staff,admin):
                answer=client.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()
                self.assertEqual(answer['mode'],'unavailable');self.assertEqual(answer['citations'],[])
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,200)
            values['expected_revision']+=1;values['permitted_user_ids']=[]
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)

    def test_reprocess_is_atomic_and_does_not_duplicate_chunks(self):
        from app.models.banking import DocumentChunk
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff);self.publish(admin,doc)
            answer=self.client.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()
            for _ in range(2):
                result=admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'reprocess'})
                self.assertEqual(result.status_code,200);self.assertEqual(result.json()['status'],'review')
                chunks=admin.get('/api/documents/versions/'+doc['id']+'/chunks').json()['items']
                self.assertEqual(len(chunks),1);self.assertEqual(chunks[0]['sequence'],1)
                self.assertEqual(self.client.get('/api/conversations/'+answer['session_id']).json()['messages'][-1]['mode'],'revoked')
                self.publish(admin,doc)
            self.assertEqual(self.client.get('/api/conversations/'+answer['session_id']).json()['messages'][-1]['mode'],'revoked')
            with SessionLocal() as db:
                self.assertEqual(db.scalar(text('SELECT count(*) FROM document_search')),1)

    def test_duplicate_replacement_is_idempotent(self):
        with self.login('staff') as staff:
            first=self.upload(staff);again=self.upload(staff,document_id=first['document_id'])
            self.assertEqual(again['id'],first['id']);self.assertEqual(again['version'],1)

    def test_archive_and_confirmed_removal_block_retrieval_and_download(self):
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff);self.publish(admin,doc)
            self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'archive'}).status_code,200)
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)
            path='/api/documents/'+doc['document_id']
            self.assertEqual(admin.request('DELETE',path,json={'confirmation':'wrong'}).status_code,409)
            self.assertEqual(admin.request('DELETE',path,json={'confirmation':doc['title']}).status_code,200)
            self.assertFalse(any(row['id']==doc['id'] for row in admin.get('/api/documents').json()['items']))

    def test_content_publication_and_optimistic_update(self):
        with self.login('admin') as admin:
            values={'slug':'fixture-contact','kind':'contact','title':'Synthetic verification contact','body':'Local test content only.','published':False}
            item=admin.post('/api/admin/content',json=values).json()
            self.assertEqual(self.client.get('/api/public/content').json()['items'],[])
            values.update(published=True,expected_revision=item['revision'])
            self.assertEqual(admin.put('/api/admin/content/'+item['id'],json=values).status_code,200)
            self.assertEqual(len(self.client.get('/api/public/content').json()['items']),1)
            self.assertEqual(admin.put('/api/admin/content/'+item['id'],json=values).status_code,409)
        self.assertEqual(self.client.get('/api/admin/content').status_code,403)

    def test_staff_customer_lookup_is_assigned_support_only(self):
        case=self.client.post('/api/support',json={'subject':'Synthetic support','body':'Fixture'}).json()['id']
        with self.login('staff') as staff:
            self.assertEqual(staff.get('/api/staff/customers').json()['items'],[])
            staff.post('/api/support/'+case+'/replies',json={'body':'Claimed case'})
            self.assertEqual(staff.get('/api/staff/customers').json()['items'][0]['id'],self.user('customer'))

    def test_staff_evidence_reaches_provider_only_for_authorized_consent(self):
        from app.api import routes
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff,'STAFF');self.publish(admin,doc)
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'generate_answer',return_value='Permitted source explanation') as provider:
                self.assertEqual(self.client.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True}).json()['mode'],'unavailable')
                provider.assert_not_called()
                self.assertEqual(staff.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':False}).json()['mode'],'documents')
                provider.assert_not_called()
                result=staff.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True})
                self.assertEqual(result.status_code,200)
                self.assertEqual(result.json()['mode'],'groq_documents')
                self.assertIn('monthly contributions',provider.call_args.kwargs['evidence'][0])

    def test_legacy_kyc_material_cannot_be_previewed_by_chunk_endpoint(self):
        from app.models.banking import Document
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff,'RESTRICTED')
            with SessionLocal() as db:
                db.get(Document,doc['document_id']).is_kyc=True;db.commit()
            self.assertEqual(admin.get('/api/documents/versions/'+doc['id']+'/chunks').status_code,404)
            self.assertEqual(admin.get('/api/documents/'+doc['document_id']+'/versions').status_code,404)
            self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'reprocess'}).status_code,404)

    def test_groq_requires_public_evidence_and_consent_and_sanitizes_failure(self):
        from app.api import routes
        from app.ai.groq_service import GroqServiceError
        with patch.object(routes.settings,'groq_chat_enabled',True), patch.object(routes,'generate_answer') as provider:
            self.assertEqual(self.client.post('/api/chat/ask',json={'question':'Hello','share_with_provider':True}).json()['mode'],'unavailable')
            provider.assert_not_called()
        with self.login('staff') as staff, self.login('admin') as admin:
            doc=self.upload(staff,'PUBLIC');self.publish(admin,doc)
        with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'generate_answer',return_value='Published source answer') as provider:
            response=self.client.post('/api/chat/ask',json={'question':'Explain monthly savings contributions'})
            self.assertEqual(response.status_code,200);self.assertEqual(response.json()['mode'],'groq_documents')
            self.assertTrue(provider.call_args.kwargs['evidence'])
            self.assertEqual(response.json()['citations'][0]['documentName'],'Savings guide')
        before=len(self.client.get('/api/conversations').json()['items'])
        with patch.object(routes.settings,'groq_chat_enabled',True), patch.object(routes,'generate_answer',side_effect=GroqServiceError('timeout')) as provider:
            response=self.client.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True})
            self.assertEqual(response.status_code,200)
            self.assertEqual(response.json()['mode'],'documents')
            self.assertEqual(response.json()['reason'],'provider_unavailable_local_sources')
            self.assertIn('Educational savings guidance',response.json()['answer'])
            self.assertTrue(response.json()['citations'])
            self.assertTrue(provider.call_args.kwargs['evidence'])
        self.assertEqual(len(self.client.get('/api/conversations').json()['items']),before+1)

if __name__=='__main__': unittest.main()
