"""Read-only verification of the six originals in the configured ACTIVE SQLite file.

Unlike verify_training_sources.py, this never substitutes a temporary database.
It does not log in, create sessions/users, publish, reprocess or modify records.
"""
from contextlib import closing
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))


def main():
    from sqlalchemy import create_engine, select, text
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import NullPool
    from app.core.config import settings
    from app.core.security import Identity
    from app.documents.library import citation, retrieve
    from app.documents.local_storage import storage_path
    from app.models.banking import Document, DocumentChunk, DocumentVersion, User
    from app.api.documents import inspect_chunks, list_documents

    expected = json.loads((ROOT / 'BANKWISE_RAG_SOURCE_MANIFEST.json').read_text(encoding='utf-8'))['sources']
    assert len(expected) == 6, 'Exactly six recorded originals are required.'
    database = Path(settings.database_path)
    assert database.is_file(), 'The configured active SQLite database does not exist.'
    # SQLite itself enforces read-only access, independent of application code.
    engine = create_engine('sqlite://', creator=lambda: sqlite3.connect(database.as_uri() + '?mode=ro', uri=True),
                           poolclass=NullPool, hide_parameters=True)
    sessions = sessionmaker(bind=engine, expire_on_commit=False)
    records = []
    try:
        with sessions() as db:
            account_rows = db.execute(select(User.id, User.role).where(User.active.is_(True))).all()
            administrators = [Identity(row.id, row.role) for row in account_rows if row.role == 'admin']
            assert administrators, 'An existing active administrator is required.'
            administrator = administrators[0]
            admin_listing = list_documents(db, administrator)['items']
            public_listing = list_documents(db, None)['items']
            # These are read-only role-policy probes, not claimed login sessions.
            probes = {'PUBLIC': None, 'CUSTOMER': Identity('00000000-0000-0000-0000-000000000001', 'customer'),
                      'STAFF': Identity('00000000-0000-0000-0000-000000000002', 'staff'), 'ADMIN': administrator}
            for original in expected:
                path = ROOT / 'docs' / original['filename']
                raw = path.read_bytes()
                assert hashlib.sha256(raw).hexdigest() == original['sha256'], 'An original differs from its recorded hash.'
                rows = db.execute(select(DocumentVersion, Document).join(Document).where(
                    DocumentVersion.sha256 == original['sha256'], Document.category == 'Initial training',
                    Document.deleted_at.is_(None))).all()
                assert len(rows) == 1, 'Missing or duplicated active training version.'
                version, document = rows[0]
                assert document.classification in {'PUBLIC', 'CUSTOMER', 'STAFF', 'ADMIN', 'RESTRICTED'} and not document.archived
                assert version.status == 'review' and version.reviewed_by is None, 'No source may be automatically approved/published.'
                assert version.processing_status == 'ready' and version.version == 1
                assert version.filename == original['filename'] and version.page_count == original['page_count']
                assert hashlib.sha256(storage_path(version.storage_key).read_bytes()).hexdigest() == original['sha256']
                assert hashlib.sha256(version.extracted_text.encode()).hexdigest() == version.text_sha256
                pages = version.extracted_text.split('\n\f\n')
                chunks = db.scalars(select(DocumentChunk).where(DocumentChunk.version_id == version.id).order_by(DocumentChunk.sequence)).all()
                assert len(chunks) == original['chunk_count'] and len(pages) == version.page_count
                assert [chunk.sequence for chunk in chunks] == list(range(1, len(chunks) + 1))
                for chunk in chunks:
                    assert chunk.page and 1 <= chunk.page <= version.page_count
                    assert chunk.content == pages[chunk.page - 1][chunk.start:chunk.end]
                    reference = citation(chunk, version, document)
                    assert reference['document_id'] == document.id and reference['version_id'] == version.id
                    assert reference['chunk_id'] == chunk.id and reference['page'] == chunk.page
                    assert reference['original_filename'] == version.filename and reference['publication_status'] == 'review'
                indexed = db.scalar(text('SELECT count(*) FROM document_search WHERE chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:id)'), {'id': version.id})
                assert indexed == len(chunks)
                term = next(word for word in re.findall(r'[A-Za-z]{4,}', chunks[0].content) if word.lower() not in {'this', 'with', 'from'})
                searchable = db.scalar(text('SELECT count(*) FROM document_search WHERE document_search MATCH :term AND chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:id)'), {'term': '"' + term + '"', 'id': version.id}) > 0
                assert searchable
                assert version.id in {row['id'] for row in admin_listing}
                assert version.id not in {row['id'] for row in public_listing}
                assert len(inspect_chunks(version.id, identity=administrator, db=db)['items']) == len(chunks)
                counts = {scope: len(retrieve(db, identity, term)) for scope, identity in probes.items()}
                assert all(count == 0 for count in counts.values()), 'Draft text must not enter any answer scope.'
                records.append({'filename': version.filename, 'title': document.title, 'sha256': version.sha256,
                                'document_id': document.id, 'version_id': version.id, 'version': version.version,
                                'classification': document.classification, 'publication_status': version.status,
                                'processing_status': version.processing_status, 'page_count': version.page_count,
                                'chunk_count': len(chunks), 'fts_indexed_chunks': indexed, 'fts_search_verified': searchable,
                                'extracted_text_characters': len(version.extracted_text), 'page_offsets_verified': True,
                                'private_original_hash_verified': True, 'citation_metadata_verified': True,
                                'admin_listing_and_chunk_preview_verified': True, 'draft_answer_policy_probe_counts': counts})
            # Anonymous HTTP checks use the actual active library via read-only sessions.
            # Authentication dependencies are not replaced or bypassed.
            from fastapi.testclient import TestClient
            from app.database.connection import get_db
            from app.main import app

            def readonly_db():
                with sessions() as session:
                    yield session

            previous = app.dependency_overrides.get(get_db)
            app.dependency_overrides[get_db] = readonly_db
            client = TestClient(app)  # no lifespan/startup or database initializer
            try:
                public = client.get('/api/public/documents')
                assert public.status_code == 200 and not public.json()['items']
                assert client.get('/api/documents').status_code == 401
                assert client.get('/api/auth/me').status_code == 401
            finally:
                client.close()
                if previous is None:
                    app.dependency_overrides.pop(get_db, None)
                else:
                    app.dependency_overrides[get_db] = previous
            role_counts = {role: sum(row.role == role for row in account_rows) for role in ('customer', 'staff', 'admin')}
    finally:
        engine.dispose()
    result = {'verification_scope': 'CONFIGURED ACTIVE SQLITE DATABASE, opened read-only; not disposable storage',
              'database_is_default_project_file': database == ROOT / 'backend/data/bankwise.sqlite3',
              'source_count': len(records), 'total_pages': sum(row['page_count'] for row in records),
              'total_chunks': sum(row['chunk_count'] for row in records), 'sources': records,
              'anonymous_http_public_listing': 'VERIFIED: zero internal documents',
              'anonymous_http_private_library_and_me': 'VERIFIED: 401',
              'active_role_account_counts': role_counts,
              'policy_probe_scope': 'Read-only library calls; CUSTOMER/STAFF probes are not authenticated accounts or login tests.',
              'active_authenticated_session_tests': 'NOT TESTED: no credentials requested/read; separate full-suite/browser fixture tests cover sessions.',
              'approved_answer_from_six_sources': 'PENDING explicit independent administrator review and publication',
              'publication_performed': False, 'records_modified_by_verifier': False}
    (ROOT / 'BANKWISE_ACTIVE_RAG_VERIFICATION.json').write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'VERIFIED ACTIVE LIBRARY: {len(records)} originals, {result["total_pages"]} pages, {result["total_chunks"]} chunks; all awaiting review, current administrator audience choices preserved.')
    print('Original/private-copy hashes, text storage, page offsets, FTS, citation metadata and draft boundaries verified. No record changed or published.')


if __name__ == '__main__':
    main()
