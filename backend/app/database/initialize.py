from sqlalchemy import inspect
from app.database.connection import Base, engine, SessionLocal
from app.models.banking import SchemaVersion, Product, Fee
from app.database.migrations import migrate_v1, migrate_v2, create_search_index

def initialize_database():
    tables = set(inspect(engine).get_table_names())
    if tables and 'schema_version' not in tables:
        raise RuntimeError('Unrecognized SQLite database. Use a new file; existing data was not changed.')
    upgraded = False
    if tables:
        with SessionLocal() as db:
            version = db.get(SchemaVersion, 1)
            if not version or version.version not in (1, 2, 3):
                raise RuntimeError('Unsupported SQLite schema version; reviewed migration required.')
            number = version.version
        if number == 1:
            migrate_v1(engine)
            upgraded = True
        if number in (1, 2):
            migrate_v2(engine)
        Base.metadata.create_all(engine)
        create_search_index(engine, rebuild=upgraded)
        return
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add(SchemaVersion(id=1, version=3))
        db.add(Product(id='educational-savings', name='Simulated savings', category='Savings',
                       description='Educational savings illustration; not a real bank offer.',
                       terms={'interestRate': 'User-selected in calculator', 'minDeposit': 'No real deposits'}))
        db.add(Fee(id='educational-simulation', service='Simulated account activity', category='Simulation',
                   fee='No real charge', notes='Educational activity only.'))
        db.commit()
    create_search_index(engine, rebuild=True)
