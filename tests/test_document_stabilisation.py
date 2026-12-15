"""Document editing regressions in disposable SQLite; never real originals."""
import unittest
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
import test_sqlite_application as base
from test_sqlite_application import app, HEADERS

class DocumentStabilisationTests(unittest.TestCase):
    setUp=base.SQLiteApplicationTests.setUp
    login=base.SQLiteApplicationTests.login
    upload=base.SQLiteApplicationTests.upload
    publish=base.SQLiteApplicationTests.publish

    def test_two_document_edits_remain_isolated_and_stale_writes_fail(self):
        with self.login('admin') as admin,self.login('staff') as staff:
            first=self.upload(staff,'RESTRICTED',content=b'Synthetic first document.')
            second=self.upload(staff,'RESTRICTED',content=b'Synthetic second document.')
            values={'title':'First saved','description':'First only','category':'Testing','classification':'RESTRICTED','expected_revision':1}
            self.assertEqual(admin.patch('/api/documents/'+first['document_id'],json=values).status_code,200)
            self.assertEqual(admin.patch('/api/documents/'+first['document_id'],json={**values,'title':'Stale overwrite'}).status_code,409)
            values={**values,'title':'Second saved','description':'Second only'}
            self.assertEqual(admin.patch('/api/documents/'+second['document_id'],json=values).status_code,200)
            rows={r['document_id']:r for r in admin.get('/api/documents').json()['items']}
            self.assertEqual(rows[first['document_id']]['title'],'First saved')
            self.assertEqual(rows[second['document_id']]['description'],'Second only')
            self.assertTrue(all(rows[r['document_id']]['status']=='review' for r in (first,second)))

    def test_concurrent_edit_same_revision_has_one_winner(self):
        with self.login('staff') as staff:doc=self.upload(staff,'STAFF')
        def edit(title):
            with self.login('admin') as admin:
                return admin.patch('/api/documents/'+doc['document_id'],json={'title':title,'classification':'STAFF','expected_revision':1}).status_code
        with ThreadPoolExecutor(max_workers=2) as pool:self.assertEqual(sorted(pool.map(edit,['One title','Other title'])),[200,409])

    def test_chunk_preview_pages_are_bounded_and_admin_only(self):
        content=('Synthetic chunk paging evidence. '*80+'\n\n')*100
        with self.login('admin') as admin,self.login('staff') as staff:
            doc=self.upload(staff,'RESTRICTED',content=content.encode())
            path='/api/documents/versions/'+doc['id']+'/chunks'
            first=admin.get(path+'?limit=25&offset=0').json()
            second=admin.get(path+'?limit=25&offset=25').json()
            self.assertGreater(first['total'],25);self.assertEqual(len(first['items']),25)
            self.assertTrue(set(r['chunk_id'] for r in first['items']).isdisjoint(r['chunk_id'] for r in second['items']))
            self.assertEqual(first['items'][0]['sequence'],1);self.assertEqual(second['items'][0]['sequence'],26)
            self.assertEqual(admin.get(path+'?limit=1001').status_code,422)
            self.assertEqual(staff.get(path).status_code,403)
            self.assertEqual(self.client.get(path).status_code,403)

    def test_public_information_is_listed_without_download_permission(self):
        with self.login('admin') as admin,self.login('staff') as staff,TestClient(app) as visitor:
            doc=self.upload(staff,'PUBLIC');self.publish(admin,doc)
            for client in (visitor,self.client,staff,admin):
                route='/api/public/documents' if client is visitor else '/api/documents'
                self.assertTrue(any(row['id']==doc['id'] for row in client.get(route).json()['items']))
            public=visitor.get('/api/public/documents').json()['items'][0]
            self.assertFalse(public['can_download']);self.assertNotIn('original_filename',public)
            self.assertEqual(visitor.get('/api/public/documents/versions/'+doc['id']+'/download').status_code,404)
            self.assertEqual(self.client.get('/api/documents/versions/'+doc['id']+'/download').status_code,404)
            self.assertEqual(self.client.get('/api/documents/'+doc['document_id']+'/versions').status_code,200)
            self.assertEqual(visitor.post('/api/public/chat/ask',headers=HEADERS,json={'question':'monthly savings contributions'}).json()['mode'],'documents')
