"""Versioned, local-only SQLite upgrades. Never connect to a database server."""
from datetime import datetime, timezone
from contextlib import closing
from pathlib import Path
import sqlite3
from sqlalchemy.schema import CreateTable
from app.models.banking import Document, DocumentChunk, DocumentVersion


def migrate_v2(engine):
    """Add invitations, private contact and shared publication history; no existing row rewrite."""
    from app.database.connection import Base
    filename = Path(engine.url.database).resolve()
    backup_dir = filename.parent / 'backups'
    backup_dir.mkdir(parents=True, exist_ok=True)
    backup = backup_dir / ('pre-v3-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')+'.sqlite3')
    with closing(sqlite3.connect(filename)) as source, closing(sqlite3.connect(backup)) as destination:
        source.backup(destination)
    with engine.begin() as connection:
        connection.exec_driver_sql('BEGIN IMMEDIATE')
        version = connection.exec_driver_sql('SELECT version FROM schema_version WHERE id=1').scalar_one()
        if version == 3:
            return
        if version != 2:
            raise RuntimeError('Schema changed during additive upgrade.')
        Base.metadata.create_all(connection)
        if connection.exec_driver_sql('PRAGMA foreign_key_check').all():
            raise RuntimeError('Referential integrity check failed; additive upgrade rolled back.')
        connection.exec_driver_sql('UPDATE schema_version SET version=3 WHERE id=1')

def rebuild(connection, engine, model, expressions=None):
    name = model.__tablename__
    temporary = name + '__upgrade'
    ddl = str(CreateTable(model.__table__).compile(engine)).replace('CREATE TABLE '+name, 'CREATE TABLE '+temporary, 1)
    connection.execute(ddl)
    old = {row[1] for row in connection.execute('PRAGMA table_info('+name+')')}
    expressions = expressions or {}
    columns = [column.name for column in model.__table__.columns if column.name in old or column.name in expressions]
    # All identifiers originate in server-owned SQLAlchemy models, never requests.
    values = [expressions.get(column, '"'+column+'"') for column in columns]
    connection.execute('INSERT INTO '+temporary+' ('+','.join(columns)+') SELECT '+','.join(values)+' FROM '+name)
    connection.execute('DROP TABLE '+name)
    connection.execute('ALTER TABLE '+temporary+' RENAME TO '+name)
    for index in model.__table__.indexes:
        from sqlalchemy.schema import CreateIndex
        connection.execute(str(CreateIndex(index).compile(engine)))

def migrate_v1(engine):
    filename = Path(engine.url.database).resolve()
    backup_dir = filename.parent / 'backups'
    backup_dir.mkdir(parents=True, exist_ok=True)
    backup = backup_dir / ('pre-v2-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')+'.sqlite3')
    with closing(sqlite3.connect(filename)) as connection:
        with closing(sqlite3.connect(backup)) as destination: connection.backup(destination)
        # SQLite requires FK enforcement outside the table-rebuild transaction.
        connection.execute('PRAGMA foreign_keys=OFF')
        connection.execute('BEGIN IMMEDIATE')
        try:
            if connection.execute('SELECT version FROM schema_version WHERE id=1').fetchone()[0] != 1:
                raise RuntimeError('Schema changed during upgrade; retry startup.')
            rebuild(connection, engine, Document, {
                'classification': "CASE WHEN lower(classification)='kyc' THEN 'RESTRICTED' ELSE upper(classification) END",
                'is_kyc': "CASE WHEN lower(classification)='kyc' THEN 1 ELSE 0 END"})
            rebuild(connection, engine, DocumentVersion)
            rebuild(connection, engine, DocumentChunk, {
                'sequence': 'row_number() OVER (PARTITION BY version_id ORDER BY page,start,id)',
                'page_end': 'page'})
            if connection.execute('PRAGMA foreign_key_check').fetchall():
                raise RuntimeError('SQLite referential integrity check failed; upgrade rolled back.')
            connection.execute('UPDATE schema_version SET version=2 WHERE id=1')
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally: connection.execute('PRAGMA foreign_keys=ON')

def create_search_index(engine, rebuild=False):
    with engine.begin() as connection:
        connection.exec_driver_sql("CREATE VIRTUAL TABLE IF NOT EXISTS document_search USING fts5(chunk_id UNINDEXED, content, tokenize='unicode61')")
        if rebuild:
            connection.exec_driver_sql('DELETE FROM document_search')
            connection.exec_driver_sql('INSERT INTO document_search(chunk_id,content) SELECT id,content FROM document_chunks')
