"""Local OS-operator provisioning of two synthetic accounts, never the owner admin.

Run with --create after reviewing the two fixed identifiers. Generated credentials
exist only in memory for an HTTP login check, then are discarded. The owner sets
each usable password privately with manage.py reset-password. Repeats never reset
an existing account. No auth dependency is overridden or cloud service contacted.
"""
import argparse
import json
from pathlib import Path
import secrets
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy import select
from app.api.administration import CreateUser, create_user
from app.core.security import Identity
from app.database.connection import SessionLocal
from app.models.banking import User
from app.services.local import audit

ACCOUNTS = (
    ('staff', 'staff@bankwise.test', 'Synthetic BankWise Staff'),
    ('customer', 'customer@bankwise.test', 'Synthetic BankWise Customer'),
)


def prepare(create=False):
    from app.main import app
    results = []
    with SessionLocal() as db:
        administrators = db.scalars(select(User).where(User.role == 'admin', User.active.is_(True))).all()
        if len(administrators) != 1:
            raise RuntimeError('Exactly one existing active administrator is required for this operator task; no account changed.')
        actor = Identity(administrators[0].id, 'admin')
        # Check all collisions before creating either account.
        for role, email, _ in ACCOUNTS:
            existing = db.scalar(select(User).where(User.email == email))
            if existing and (existing.role != role or not existing.active):
                raise RuntimeError('A synthetic identifier has conflicting access. Review in the administrator portal; no reset performed.')
        for role, email, name in ACCOUNTS:
            existing = db.scalar(select(User).where(User.email == email))
            if existing or not create:
                results.append(dict(role=role, email=email, status='EXISTS' if existing else 'NOT CREATED',
                                    login='NOT TESTED: existing password preserved' if existing else 'NOT TESTED',
                                    password_setup='Use your existing password, or privately run manage.py reset-password.'))
                continue
            password = secrets.token_urlsafe(40)
            # Reuse the application provisioning operation, including role validation,
            # customer simulation account creation, serialized write and audit.
            user = create_user(CreateUser(email=email, name=name, role=role, password=password), actor, db)
            audit(db, None, 'operator_test_account_provisioned', user['id'], operator='local_os_operator', role=role)
            db.commit()
            with TestClient(app, headers={'X-Requested-With': 'BankWise'}) as client:
                response = client.post('/api/auth/login', json={'email': email, 'password': password})
                if response.status_code != 200 or response.json()['role'] != role:
                    raise RuntimeError('Synthetic account created but login verification failed; inspect locally.')
                assert client.get('/api/auth/me').json()['role'] == role
                assert client.get('/api/admin/users').status_code == 403
                assert client.get('/api/staff/dashboard').status_code == (200 if role == 'staff' else 403)
                assert client.get('/api/accounts').status_code == 200
                private_documents = client.get('/api/documents')
                assert private_documents.status_code == 200
                assert not private_documents.json()['items'], 'Fresh accounts must not see unpublished restricted sources.'
                answer = client.post('/api/chat/ask', json={'question': 'What are the personal loan requirements in the initial training library?'})
                assert answer.status_code == 200
                assert answer.json()['mode'] == 'unavailable' and not answer.json()['citations']
                assert client.post('/api/auth/logout', json={}).status_code == 200
                assert client.get('/api/auth/me').status_code == 401
            password = None
            results.append(dict(role=role, email=email, status='CREATED',
                                login='VERIFIED: actual active SQLite, generated credential used only in memory; logout verified',
                                permissions='VERIFIED: dashboard role matrix, no unpublished restricted documents, honest no-source RAG response',
                                password_setup='REQUIRED: privately run manage.py reset-password before browser login. No generated password retained.'))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--create', action='store_true', help='Provision missing synthetic accounts in the configured local SQLite file.')
    args = parser.parse_args()
    results = prepare(args.create)
    root = Path(__file__).resolve().parents[2]
    destination = root / 'backend/data/test-account-setup.json'
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(results, indent=2) + '\n', encoding='utf-8')
    print('Synthetic account status saved privately to backend/data/test-account-setup.json. No passwords or sessions retained in the report.')


if __name__ == '__main__':
    main()
