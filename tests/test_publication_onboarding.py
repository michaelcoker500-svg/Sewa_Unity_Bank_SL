"""Real isolated SQLite/API tests; never the active database or a real provider."""
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from sqlalchemy import select
import test_sqlite_application as base
from test_sqlite_application import app, SessionLocal, PASSWORD, HEADERS, User, hash_password
from app.models.banking import ContactMessage


class PublicApplicationTests(unittest.TestCase):
    setUp=base.SQLiteApplicationTests.setUp
    login=base.SQLiteApplicationTests.login
    user=base.SQLiteApplicationTests.user
    upload=base.SQLiteApplicationTests.upload
    publish=base.SQLiteApplicationTests.publish

    def test_registration_and_staff_invitation_routes_are_removed(self):
        with TestClient(app,headers=HEADERS) as visitor,self.login('admin') as admin:
            for path,payload in [('/api/auth/register',{'name':'No','email':'no@new.test','password':PASSWORD}),
                                 ('/api/auth/register/customer',{'name':'No','email':'no@new.test','password':PASSWORD}),
                                 ('/api/auth/register/staff',{'name':'No','email':'no@new.test','password':PASSWORD}),
                                 ('/api/admin/staff-invitations',{'email':'no@new.test'})]:
                self.assertEqual(visitor.post(path,json=payload).status_code,404)
            self.assertEqual(admin.get('/api/admin/staff-invitations').status_code,404)
            self.assertEqual(admin.post('/api/admin/users',json={'name':'No customer','email':'no-customer@new.test','password':PASSWORD,'role':'customer'}).status_code,422)
            created=admin.post('/api/admin/users',json={'name':'Another admin','email':'another-admin@new.test','password':PASSWORD})
            self.assertEqual(created.status_code,201);self.assertEqual(created.json()['role'],'admin')

    def test_contact_storage_management_and_no_fake_delivery(self):
        values={'name':'Synthetic sender','email':'sender@new.test','subject':'Simulation help','message':'A synthetic enquiry','category':'Technical support'}
        with TestClient(app,headers=HEADERS) as visitor,self.login('admin') as admin,self.login('staff') as staff:
            self.assertEqual(visitor.post('/api/public/contact',json={**values,'email':'invalid'}).status_code,422)
            self.assertEqual(visitor.post('/api/public/contact',json={**values,'website':'spam'}).status_code,422)
            result=visitor.post('/api/public/contact',json=values)
            self.assertEqual(result.status_code,201);self.assertEqual(result.json()['delivery'],'stored_locally')
            row=admin.get('/api/staff/contact-messages?q=Simulation&status=new').json()['items'][0]
            self.assertEqual(row['email'],values['email'])
            self.assertEqual(visitor.get('/api/staff/contact-messages').status_code,401)
            self.assertEqual(self.client.get('/api/staff/contact-messages').status_code,403)
            path='/api/staff/contact-messages/'+row['id']
            changed=admin.patch(path,json={'status':'open','assigned_to':self.user('staff'),'expected_revision':row['revision']})
            self.assertEqual(changed.status_code,200)
            self.assertEqual(staff.post(path+'/responses',json={'body':'Private staff note','kind':'internal_note'}).status_code,201)
            self.assertEqual(staff.post(path+'/responses',json={'body':'Email requested','kind':'email'}).status_code,503)
            self.assertEqual(len(staff.get(path+'/responses').json()['items']),1)
            with SessionLocal() as db:
                db.add(User(email='other-staff@new.test',name='Other staff',role='staff',password_hash=hash_password(PASSWORD)));db.commit()
            with TestClient(app,headers=HEADERS) as other:
                other.post('/api/auth/login',json={'email':'other-staff@new.test','password':PASSWORD})
                self.assertEqual(other.get('/api/staff/contact-messages').json()['items'],[])
                self.assertEqual(other.get(path+'/responses').status_code,404)
            self.assertEqual(admin.patch(path,json={'status':'closed','assigned_to':self.user('customer'),'expected_revision':changed.json()['revision']}).status_code,422)

    def test_contact_throttle_and_validation(self):
        values={'name':'Synthetic','email':'sender@new.test','subject':'Help','message':'Test'}
        with TestClient(app,headers=HEADERS) as visitor:
            self.assertEqual(visitor.post('/api/public/contact',json={**values,'message':'   '}).status_code,422)
            for _ in range(5):self.assertEqual(visitor.post('/api/public/contact',json=values).status_code,201)
            self.assertEqual(visitor.post('/api/public/contact',json=values).status_code,429)
        with SessionLocal() as db:self.assertEqual(len(db.scalars(select(ContactMessage)).all()),5)

    def test_catalog_drafts_live_replacements_history_and_permissions(self):
        values={'name':'Verified educational fixture','category':'Learning','description':'Original approved explanation','features':'Simulation only','source_note':'Internal verification note'}
        with self.login('admin') as admin:
            self.assertEqual(self.client.post('/api/admin/products',json=values).status_code,403)
            row=admin.post('/api/admin/products',json=values).json();path='/api/admin/products/'+row['id']+'/publication'
            self.assertEqual(self.client.get('/api/products/'+row['id']).status_code,404)
            self.assertEqual(admin.post(path,json={'action':'publish','expected_revision':row['revision']}).status_code,409)
            row=admin.post(path,json={'action':'approve','expected_revision':row['revision']}).json()
            row=admin.post(path,json={'action':'publish','expected_revision':row['revision']}).json()
            self.assertEqual(self.client.get('/api/products/'+row['id']).json()['description'],values['description'])
            self.assertNotIn('source_note',self.client.get('/api/products/'+row['id']).json())
            draft=admin.patch('/api/admin/products/'+row['id'],json={**values,'description':'New draft','expected_revision':row['revision']}).json()
            self.assertEqual(self.client.get('/api/products/'+row['id']).json()['description'],values['description'])
            self.assertEqual(admin.post(path,json={'action':'publish','expected_revision':draft['revision']}).status_code,409)
            draft=admin.post(path,json={'action':'approve','expected_revision':draft['revision']}).json()
            live=admin.post(path,json={'action':'publish','expected_revision':draft['revision']}).json()
            self.assertEqual(self.client.get('/api/products/'+row['id']).json()['description'],'New draft')
            self.assertGreaterEqual(len(admin.get('/api/admin/products/'+row['id']+'/history').json()['items']),6)
            self.assertEqual(admin.post(path,json={'action':'unpublish','expected_revision':live['revision']}).status_code,200)
            self.assertEqual(self.client.get('/api/products/'+row['id']).status_code,404)

    def test_fee_amount_percentage_dates_and_effective_filter(self):
        values={'service':'Synthetic fixed fee','category':'Learning','charge_type':'fixed','amount':'1.25','description':'Educational test amount'}
        with self.login('admin') as admin:
            self.assertEqual(admin.post('/api/admin/fees',json={**values,'amount':'-1'}).status_code,422)
            self.assertEqual(admin.post('/api/admin/fees',json={**values,'charge_type':'percentage','percentage':'101'}).status_code,422)
            self.assertEqual(admin.post('/api/admin/fees',json={**values,'effective_date':'2030-01-01','expiry_date':'2029-01-01'}).status_code,422)
            row=admin.post('/api/admin/fees',json={**values,'effective_date':'2099-01-01'}).json();path='/api/admin/fees/'+row['id']+'/publication'
            row=admin.post(path,json={'action':'approve','expected_revision':row['revision']}).json()
            row=admin.post(path,json={'action':'publish','expected_revision':row['revision']}).json()
            self.assertFalse(any(item['id']==row['id'] for item in self.client.get('/api/fees').json()['items']))

    def test_about_plaintext_revision_and_publication(self):
        with self.login('admin') as admin:
            values={'slug':'about-purpose','kind':'page','title':'Our Purpose','body':'Educational fixture <script>never executed</script>','published':False}
            row=admin.post('/api/admin/content',json=values).json()
            self.assertEqual(self.client.get('/api/public/content').json()['items'],[])
            result=admin.put('/api/admin/content/'+row['id'],json={**values,'published':True,'expected_revision':row['revision']})
            self.assertEqual(result.status_code,200)
            self.assertEqual(self.client.get('/api/public/content').json()['items'][0]['body'],values['body'])
            self.assertEqual(len(admin.get('/api/admin/content/'+row['id']+'/history').json()['items']),2)
            self.assertEqual(self.client.get('/api/admin/content/'+row['id']+'/history').status_code,403)

    def test_public_knowledge_is_separate_from_original_download_and_internal_metadata(self):
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            doc=self.upload(staff,'PUBLIC');self.publish(admin,doc)
            public=visitor.get('/api/public/documents').json()['items']
            self.assertEqual(len(public),1);self.assertFalse(public[0]['can_download']);self.assertNotIn('original_filename',public[0])
            self.assertEqual(visitor.get('/api/public/documents/versions/'+doc['id']+'/download').status_code,404)
            self.assertEqual(staff.get('/api/documents/versions/'+doc['id']+'/download').status_code,200)
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)
            answer=visitor.post('/api/public/chat/ask',json={'question':'monthly savings contributions'}).json()
            self.assertEqual(answer['mode'],'documents')
            self.assertNotIn('original_filename',answer['citations'][0]);self.assertNotIn('text_sha256',answer['citations'][0])
            self.assertEqual(visitor.get('/api/documents/'+doc['document_id']+'/audit').status_code,401)

    def test_absent_original_download_policy_fails_closed(self):
        from app.models.banking import AppSetting
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            document=self.upload(staff,'PUBLIC')
            with SessionLocal() as db:
                db.delete(db.get(AppSetting,'document-policy:'+document['document_id']));db.commit()
            self.publish(admin,document)
            public=visitor.get('/api/public/documents').json()['items']
            self.assertEqual(len(public),1);self.assertFalse(public[0]['can_download']);self.assertNotIn('original_filename',public[0])
            self.assertEqual(visitor.get('/api/public/documents/versions/'+document['id']+'/download').status_code,404)
            answer=visitor.post('/api/public/chat/ask',json={'question':'monthly savings contributions'}).json()
            self.assertEqual(answer['mode'],'documents');self.assertNotIn('original_filename',answer['citations'][0])

    def test_document_review_notes_audit_and_all_role_matrix_before_provider(self):
        from app.api import routes
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            for scope in ('PUBLIC','STAFF'):
                doc=self.upload(staff,scope)
                result=admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'approve','notes':'Synthetic independent review'})
                self.assertEqual(result.status_code,200);self.assertEqual(result.json()['review_notes'],'Synthetic independent review')
                self.assertEqual(admin.post('/api/documents/versions/'+doc['id']+'/review',json={'action':'publish'}).status_code,200)
                self.assertTrue(admin.get('/api/documents/'+doc['document_id']+'/audit').json()['items'])
            private=self.upload(admin,'ADMIN')
            with SessionLocal() as db:
                db.add(User(name='Independent reviewer',email='reviewer@new.test',role='admin',password_hash=hash_password(PASSWORD)));db.commit()
            with TestClient(app,headers=HEADERS) as reviewer:
                reviewer.post('/api/auth/login',json={'email':'reviewer@new.test','password':PASSWORD});self.publish(reviewer,private)
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'generate_answer',return_value='Permitted explanation') as provider:
                for client,allowed in ((visitor,{'PUBLIC'}),(self.client,{'PUBLIC'}),(staff,{'PUBLIC','STAFF'}),(admin,{'PUBLIC','STAFF','ADMIN'})):
                    result=client.post('/api/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True})
                    self.assertEqual(result.status_code,200)
                    self.assertEqual({c['classification'] for c in result.json()['citations']},allowed)
                    self.assertTrue(provider.call_args.kwargs['evidence'])

    def test_audience_revocation_before_external_call_never_reaches_provider(self):
        from app.api import routes
        from app.models.banking import Document
        with self.login('staff') as staff,self.login('admin') as admin,TestClient(app,headers=HEADERS) as visitor:
            document=self.upload(staff,'PUBLIC');self.publish(admin,document)
            actual_retrieve=routes.retrieve
            def revoke_after_search(db,identity,question):
                matches=actual_retrieve(db,identity,question)
                with SessionLocal() as writer:
                    writer.get(Document,document['document_id']).classification='ADMIN';writer.commit()
                return matches
            with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'retrieve',side_effect=revoke_after_search),patch.object(routes,'generate_answer') as provider:
                result=visitor.post('/api/public/chat/ask',json={'question':'monthly savings contributions','share_with_provider':True})
                self.assertEqual(result.status_code,409)
                provider.assert_not_called()
