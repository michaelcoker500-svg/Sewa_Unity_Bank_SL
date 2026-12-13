from pathlib import Path
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.core.config import settings
class Base(DeclarativeBase): pass
Path(settings.database_path).parent.mkdir(parents=True, exist_ok=True)
engine = create_engine('sqlite:///' + settings.database_path, connect_args={'check_same_thread': False, 'timeout': 15}, hide_parameters=True)
@event.listens_for(engine, 'connect')
def configure_sqlite(connection, _record):
    connection.execute('PRAGMA foreign_keys=ON')
    connection.execute('PRAGMA busy_timeout=15000')
    connection.execute('PRAGMA journal_mode=WAL')
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
def get_db():
    with SessionLocal() as session:
        try: yield session
        except Exception:
            session.rollback()
            raise
