"""Deadline additions: disposable SQLite only; no active publications/users changed."""
import unittest
from fastapi.testclient import TestClient
from sqlalchemy import select
import test_sqlite_application as base
from test_sqlite_application import app, SessionLocal, HEADERS
from app.models.banking import Notification
from app.services.notifications import emit

class QualityTests(unittest.TestCase):
    setUp=base.SQLiteApplicationTests.setUp
    login=base.SQLiteApplicationTests.login
    user=base.SQLiteApplicationTests.user

    def test_education_and_global_search_are_inactive_after_requested_rollback(self):
        with TestClient(app) as visitor:
            self.assertEqual(visitor.get('/api/education').status_code,404)
            self.assertEqual(visitor.get('/api/search?q=budget').status_code,404)
        self.assertEqual(self.client.get('/api/education/progress').status_code,404)
        self.assertEqual(self.client.put('/api/education/saving/progress',json={'saved':True}).status_code,404)

    def test_real_announcement_notification_read_all_ownership_and_revocation(self):
        with self.login('admin') as admin,self.login('staff') as staff:
            before=len(self.client.get('/api/notifications').json()['items'])
            values=dict(slug='readiness-notice',kind='announcement',title='Synthetic publication notice',body='Fixture only.',published=False)
            row=admin.post('/api/admin/content',json=values).json()
            self.assertEqual(len(self.client.get('/api/notifications').json()['items']),before)
            saved=admin.put('/api/admin/content/'+row['id'],json={**values,'published':True,'expected_revision':row['revision']}).json()
            notice=next(r for r in self.client.get('/api/notifications').json()['items'] if r['category']=='announcement')
            self.assertIsNone(notice['read_at']);self.assertEqual(staff.patch('/api/notifications/'+notice['id'],json={}).status_code,404)
            self.assertEqual(self.client.post('/api/notifications/read-all',json={}).status_code,200)
            self.assertTrue(all(r['read_at'] for r in self.client.get('/api/notifications').json()['items']))
            admin.put('/api/admin/content/'+row['id'],json={**values,'expected_revision':saved['revision']})
            self.assertFalse(any(r['category']=='announcement' for r in self.client.get('/api/notifications').json()['items']))

    def test_notification_current_role_filter(self):
        with SessionLocal() as db:
            emit(db,'account','Staff only notice',roles=('staff','admin'));db.commit()
        self.assertFalse(any(r['message']=='Staff only notice' for r in self.client.get('/api/notifications').json()['items']))
        with self.login('staff') as staff:self.assertTrue(any(r['message']=='Staff only notice' for r in staff.get('/api/notifications').json()['items']))

    def test_conversation_rename_pagination_and_cross_owner(self):
        answer=self.client.post('/api/chat/ask',json={'question':'Synthetic unavailable query'}).json();cid=answer['session_id']
        self.assertEqual(self.client.patch('/api/conversations/'+cid,json={'title':'Renamed learning question'}).status_code,200)
        self.assertEqual(self.client.get('/api/conversations?limit=1').json()['items'][0]['title'],'Renamed learning question')
        self.assertEqual(self.client.get('/api/conversations?offset=1').json()['items'],[])
        self.assertEqual(self.client.get('/api/conversations?limit=1000').status_code,422)
        with self.login('staff') as staff:self.assertEqual(staff.patch('/api/conversations/'+cid,json={'title':'Steal'}).status_code,404)

    def test_failed_provider_requests_consume_authenticated_rate_budget(self):
        from unittest.mock import patch
        from app.api import routes
        from app.ai.groq_service import GroqServiceError
        from app.models.banking import LoginAttempt
        import hashlib
        key=hashlib.sha256(('assistant-attempt|'+self.user('customer')).encode()).hexdigest()
        with patch.object(routes.settings,'groq_chat_enabled',True),patch.object(routes,'generate_answer',side_effect=GroqServiceError('connection_error')) as provider:
            with SessionLocal() as db:
                db.add_all([LoginAttempt(fingerprint=key) for _ in range(29)]);db.commit()
            values={'question':'What is interest?','answer_scope':'general','share_with_provider':True}
            self.assertEqual(self.client.post('/api/chat/ask',json=values).status_code,503)
            self.assertEqual(self.client.post('/api/chat/ask',json=values).status_code,429)
            self.assertEqual(provider.call_count,1)
