"""Trusted local operator commands. Passwords are prompted, never arguments."""
import argparse
from getpass import getpass
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sqlalchemy import delete, func, select
from app.api.auth import Signup
from app.core.security import hash_password
from app.database.connection import SessionLocal
from app.database.initialize import initialize_database
from app.models.banking import LoginSession, User
from app.services.local import audit, write_lock

def main():
    parser = argparse.ArgumentParser(description='Manage this local SQLite database only.')
    parser.add_argument('command', choices=['create-admin', 'reset-password'])
    args = parser.parse_args()
    email = input('Account email: ').strip().lower()
    name = input('Administrator display name: ').strip() if args.command == 'create-admin' else 'Reset'
    password = getpass('New password (at least 10 characters): ')
    if password != getpass('Confirm password: '):
        raise SystemExit('Passwords do not match. No changes made.')
    try: values = Signup(email=email, name=name, password=password)
    except Exception: raise SystemExit('Invalid email, name or password length. No changes made.') from None
    hashed = hash_password(values.password)
    initialize_database()
    with SessionLocal() as db:
        write_lock(db)
        user = db.scalar(select(User).where(User.email == values.email))
        if args.command == 'create-admin':
            if db.scalar(select(func.count()).select_from(User).where(User.role == 'admin')):
                raise SystemExit('An administrator already exists. Use the administrator portal to provision other users.')
            if user: raise SystemExit('Account already exists; no changes made.')
            user = User(email=values.email, name=values.name, password_hash=hashed, role='admin')
            db.add(user); db.flush()
            audit(db, None, 'operator_admin_bootstrap', user.id, operator='local_os_operator')
        else:
            if not user or not user.active: raise SystemExit('An active account is required; no changes made.')
            user.password_hash = hashed
            db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
            audit(db, None, 'operator_password_reset', user.id, operator='local_os_operator')
        db.commit()
    print('Local operation completed. No cloud service was contacted.')

if __name__ == '__main__': main()
