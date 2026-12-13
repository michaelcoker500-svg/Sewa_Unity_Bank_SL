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
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from fastapi.testclient import TestClient
from sqlalchemy import select, text, event
from app.main import app
from app.database.connection import Base, engine, SessionLocal
from app.database.initialize import initialize_database
from app.models.banking import User, Account, LoginSession, AuditEvent, DocumentVersion
from app.core.security import COOKIE, hash_password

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

    def test_operator_synthetic_setup_preserves_admin_and_is_idempotent(self):
        from tools.prepare_test_accounts import prepare
        with SessionLocal() as db:
            admin_before = db.get(User, self.user('admin')).password_hash
        preview = prepare(False)
        self.assertTrue(all(row['status'] == 'NOT CREATED' for row in preview))
        created = prepare(True)
        self.assertTrue(all(row['status'] == 'CREATED' for row in created))
        self.assertTrue(all(row['login'].startswith('VERIFIED') for row in created))
        with SessionLocal() as db:
            before = {row.email: row.password_hash for row in db.scalars(select(User)).all()}
        repeated = prepare(True)
        self.assertTrue(all(row['status'] == 'EXISTS' for row in repeated))
        with SessionLocal() as db:
            after = {row.email: row.password_hash for row in db.scalars(select(User)).all()}
            self.assertEqual(db.get(User, self.user('admin')).password_hash, admin_before)
        self.assertEqual(before, after)

    def test_operator_synthetic_setup_rejects_conflicts_before_creation(self):
        from tools.prepare_test_accounts import prepare
        with SessionLocal() as db:
            db.add(User(email='customer@bankwise.test', name='Conflict', role='staff', password_hash=hash_password(PASSWORD)))
            db.commit()
        with self.assertRaises(RuntimeError):
            prepare(True)
        with SessionLocal() as db:
            self.assertIsNone(db.scalar(select(User).where(User.email == 'staff@bankwise.test')))

    def test_registration_is_customer_only(self):
        with TestClient(app, headers=HEADERS) as client:
            values = {'name':'New', 'email':'new@test.invalid','password':PASSWORD}
            self.assertEqual(client.post('/api/auth/register',json={**values,'role':'admin'}).status_code,422)
            response = client.post('/api/auth/register', json=values)
            self.assertEqual(response.status_code,201)
            self.assertEqual(response.json()['role'],'customer')
            self.assertNotIn('password', response.text)
            self.assertEqual(client.get('/api/accounts').json()['items'][0]['balance'],0)
            self.assertEqual(client.post('/api/auth/register',json=values).status_code,409)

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
            self.assertEqual(admin.patch(path,json={'expected_role':'admin','role':'staff'}).status_code,409)
            self.assertEqual(admin.patch(path,json={'expected_role':'admin','role':'admin','active':False}).status_code,409)
            target='/api/admin/users/'+self.user('customer')
            self.assertEqual(admin.patch(target,json={'expected_role':'staff','role':'admin'}).status_code,409)
            self.assertEqual(admin.patch(target,json={'expected_role':'customer','role':'staff'}).status_code,200)
            self.assertEqual(self.client.get('/api/auth/me').status_code,401)

    def test_concurrent_role_replacement_expected_role(self):
        with self.login('admin') as admin: cookies=dict(admin.cookies)
        path='/api/admin/users/'+self.user('customer')
        def replace(role):
            with TestClient(app,headers=HEADERS,cookies=cookies) as client:
                return client.patch(path,json={'expected_role':'customer','role':role}).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(replace,['staff','admin'])),[200,409])

    def test_audit_failure_rolls_back_role_change(self):
        def fail(*_args): raise RuntimeError('synthetic audit failure')
        with self.login('admin') as admin:
            event.listen(AuditEvent,'before_insert',fail)
            try:
                with self.assertRaises(Exception):
                    admin.patch('/api/admin/users/'+self.user('customer'),json={'expected_role':'customer','role':'staff'})
            finally: event.remove(AuditEvent,'before_insert',fail)
        self.assertEqual(self.client.get('/api/auth/me').json()['role'],'customer')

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
            other.post('/api/auth/register',json={'email':'other@test.invalid','password':PASSWORD,'name':'Other'})
            self.assertEqual(other.get('/api/support/'+case+'/replies').status_code,404)
            self.assertEqual(other.get('/api/support').json()['items'],[])

    def upload(self, client, classification='customer', document_id='', content=b'Educational savings guidance explains monthly contributions and compound interest.'):
        response=client.post('/api/documents',data={'title':'Savings guide','classification':classification,'document_id':document_id},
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
        with self.login('admin') as admin:
            doc=self.upload(admin)
            self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'approve'}).status_code,403)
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
            self.assertEqual(admin.post('/api/admin/products',json=values).status_code,201)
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
            self.assertIsNone(answer['reason'])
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

    def test_assistant_missing_key_and_provider_failures_are_sanitized(self):
        from app.api import routes
        from app.ai.groq_service import GroqServiceError
        with self.login('staff') as staff, self.login('admin') as admin:
            self.publish(admin, self.upload(staff, 'PUBLIC'))
        with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes.settings, 'groq_api_key', None):
            self.assertEqual(self.client.get('/api/chat/status').json()['external_synthesis_configured'], False)
            missing = self.client.post('/api/chat/ask', json={'question': 'monthly savings contributions', 'share_with_provider': True})
            self.assertEqual(missing.status_code, 503)
            self.assertEqual(missing.json()['detail']['code'], 'assistant_not_configured')
        for code in ('authentication_failed', 'rate_limited', 'timeout', 'connection_error', 'provider_error', 'invalid_response'):
            with patch.object(routes.settings, 'groq_chat_enabled', True), patch.object(routes, 'generate_answer', side_effect=GroqServiceError(code)):
                result = self.client.post('/api/chat/ask', json={'question': 'monthly savings contributions', 'share_with_provider': True})
                self.assertEqual(result.status_code, 504 if code == 'timeout' else 503)
                self.assertEqual(result.json()['detail']['code'], 'assistant_' + code)

    def test_public_retrieval_excludes_every_internal_classification(self):
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            for scope in ('CUSTOMER','STAFF','RESTRICTED'):
                doc=self.upload(staff,scope);self.publish(admin,doc)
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
            doc=self.upload(staff,'PUBLIC');self.publish(admin,doc)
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
            values={'expected_revision':current['revision'],'title':current['title'],'classification':'PUBLIC'}
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            self.assertEqual(visitor.get('/api/public/documents').json()['items'],[])
            path='/api/documents/versions/'+doc['id']+'/review'
            self.assertEqual(admin.post(path,json={'action':'publish'}).status_code,409)
            self.publish(admin,doc)
            self.assertEqual(len(visitor.get('/api/public/documents').json()['items']),1)
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,409)

    def test_restricted_requires_explicit_grant_and_revocation_is_effective(self):
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff,'RESTRICTED');self.publish(admin,doc)
            self.assertEqual(staff.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()['mode'],'unavailable')
            self.assertEqual(admin.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json()['mode'],'documents')
            current=next(row for row in admin.get('/api/documents').json()['items'] if row['id']==doc['id'])
            values={'expected_revision':current['revision'],'title':current['title'],'classification':'RESTRICTED','permitted_user_ids':[self.user('customer')]}
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            answer=self.client.post('/api/chat/ask',json={'question':'monthly savings contributions'}).json();self.assertEqual(answer['mode'],'documents')
            values['expected_revision']+=1;values['permitted_user_ids']=[]
            self.assertEqual(admin.patch('/api/documents/'+doc['document_id'],json=values).status_code,200)
            self.assertEqual(self.client.get('/api/conversations/'+answer['session_id']).json()['messages'][-1]['mode'],'revoked')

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

    def test_internal_evidence_never_reaches_external_provider(self):
        from app.api import routes
        with self.login('staff') as staff,self.login('admin') as admin:
            doc=self.upload(staff,'STAFF');self.publish(admin,doc)
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'generate_answer') as provider:
                self.assertEqual(staff.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True}).json()['mode'],'documents')
                provider.assert_not_called()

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
        before=len(self.client.get('/api/conversations').json()['items'])
        with patch.object(routes.settings,'groq_chat_enabled',True), patch.object(routes,'generate_answer',side_effect=GroqServiceError('timeout')) as provider:
            response=self.client.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True})
            self.assertEqual(response.status_code,504)
            self.assertEqual(response.json()['detail']['code'], 'assistant_timeout')
            self.assertTrue(provider.call_args.kwargs['evidence'])
        self.assertEqual(len(self.client.get('/api/conversations').json()['items']),before)

if __name__=='__main__': unittest.main()
