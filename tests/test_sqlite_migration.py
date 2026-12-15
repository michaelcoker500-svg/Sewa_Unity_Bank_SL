import tempfile
import unittest
import sys
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend'))
from sqlalchemy import create_engine,text
from sqlalchemy.orm import sessionmaker

class SQLiteMigrationTests(unittest.TestCase):
    def test_v2_additive_upgrade_preserves_users_and_fts_and_is_idempotent(self):
        from app.database import initialize
        from app.models.banking import User, SchemaVersion
        with tempfile.TemporaryDirectory(prefix='bankwise-v3-test-') as temporary:
            engine=create_engine('sqlite:///'+str(Path(temporary)/'v2.sqlite3'))
            factory=sessionmaker(bind=engine)
            try:
                with patch.object(initialize,'engine',engine),patch.object(initialize,'SessionLocal',factory):initialize.initialize_database()
                with factory() as db:
                    db.add(User(id='preserved-user',email='migration@new.test',name='Synthetic owner',role='admin',password_hash='synthetic-not-a-real-credential'))
                    db.get(SchemaVersion,1).version=2;db.commit()
                with engine.begin() as connection:
                    for table in ('contact_responses','contact_messages','staff_invitations','publication_revisions'):
                        connection.exec_driver_sql('DROP TABLE '+table)
                    connection.exec_driver_sql("INSERT INTO document_search(chunk_id,content) VALUES ('preserved-index','Synthetic migration search row')")
                with patch.object(initialize,'engine',engine),patch.object(initialize,'SessionLocal',factory):initialize.initialize_database()
                with engine.connect() as connection:
                    self.assertEqual(connection.scalar(text('SELECT version FROM schema_version')),3)
                    self.assertEqual(connection.scalar(text("SELECT name FROM users WHERE id='preserved-user'")),'Synthetic owner')
                    self.assertEqual(connection.scalar(text("SELECT count(*) FROM document_search WHERE chunk_id='preserved-index'")),1)
                    self.assertEqual(connection.execute(text('PRAGMA foreign_key_check')).all(),[])
                    self.assertEqual(connection.scalar(text('SELECT count(*) FROM staff_invitations')),0)
                backups=list((Path(temporary)/'backups').glob('pre-v3-*.sqlite3'))
                self.assertEqual(len(backups),1)
                with patch.object(initialize,'engine',engine),patch.object(initialize,'SessionLocal',factory):initialize.initialize_database()
                self.assertEqual(len(list((Path(temporary)/'backups').glob('pre-v3-*.sqlite3'))),1)
            finally:engine.dispose()

    def test_v1_upgrade_preserves_records_foreign_keys_and_backup(self):
        from app.database import initialize
        with tempfile.TemporaryDirectory(prefix='bankwise-upgrade-test-') as temporary:
            engine=create_engine('sqlite:///'+str(Path(temporary)/'old.sqlite3'))
            try:
                with engine.begin() as connection:
                    for sql in [
                        'CREATE TABLE schema_version(id INTEGER PRIMARY KEY,version INTEGER NOT NULL)',
                        "INSERT INTO schema_version VALUES(1,1)",
                        'CREATE TABLE users(id TEXT PRIMARY KEY,created_at INTEGER NOT NULL,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL,active BOOLEAN NOT NULL)',
                        "INSERT INTO users VALUES('fixture',1,'migration@test.invalid','Fixture','','synthetic-hash','admin',1)",
                        'CREATE TABLE documents(id TEXT PRIMARY KEY,created_at INTEGER NOT NULL,owner_id TEXT REFERENCES users(id),title TEXT NOT NULL,classification TEXT NOT NULL)',
                        "INSERT INTO documents VALUES('doc',1,'fixture','Preserved document','staff')",
                        'CREATE TABLE document_versions(id TEXT PRIMARY KEY,created_at INTEGER NOT NULL,document_id TEXT REFERENCES documents(id),version INTEGER NOT NULL,filename TEXT NOT NULL,storage_key TEXT UNIQUE NOT NULL,mime_type TEXT NOT NULL,size INTEGER NOT NULL,sha256 TEXT NOT NULL,status TEXT NOT NULL,processing_status TEXT NOT NULL,uploaded_by TEXT REFERENCES users(id),reviewed_by TEXT REFERENCES users(id))',
                        "INSERT INTO document_versions VALUES('version',1,'doc',1,'original.txt','opaque.bin','text/plain',4,'synthetic-hash','review','ready','fixture',NULL)",
                        'CREATE TABLE document_chunks(id TEXT PRIMARY KEY,created_at INTEGER NOT NULL,version_id TEXT REFERENCES document_versions(id),page INTEGER NOT NULL,content TEXT NOT NULL,start INTEGER NOT NULL,end INTEGER NOT NULL)',
                        "INSERT INTO document_chunks VALUES('chunk',1,'version',1,'Preserved migration content',0,27)",
                    ]:connection.exec_driver_sql(sql)
                factory=sessionmaker(bind=engine)
                with patch.object(initialize,'engine',engine),patch.object(initialize,'SessionLocal',factory):initialize.initialize_database()
                with engine.connect() as connection:
                    self.assertEqual(connection.scalar(text('SELECT version FROM schema_version')),3)
                    self.assertEqual(connection.scalar(text('SELECT classification FROM documents')),'STAFF')
                    self.assertEqual(connection.scalar(text('SELECT content FROM document_chunks')),'Preserved migration content')
                    self.assertEqual(connection.scalar(text('SELECT sequence FROM document_chunks')),1)
                    self.assertEqual(connection.execute(text('PRAGMA foreign_key_check')).all(),[])
                    self.assertEqual(connection.scalar(text('SELECT count(*) FROM document_search')),1)
                self.assertEqual(len(list((Path(temporary)/'backups').glob('*.sqlite3'))),2)
                # Startup a second time is idempotent and does not recreate a backup.
                with patch.object(initialize,'engine',engine),patch.object(initialize,'SessionLocal',factory):initialize.initialize_database()
                self.assertEqual(len(list((Path(temporary)/'backups').glob('*.sqlite3'))),2)
            finally:engine.dispose()
