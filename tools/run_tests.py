"""Offline suite: isolated SQLite file, outbound network denied."""
from pathlib import Path
import os
import socket
import sys
import tempfile
import unittest

root = Path(__file__).resolve().parents[1]
original_connect = socket.socket.connect
def local_only(self, address):
    if isinstance(address, tuple) and address[0] not in ('127.0.0.1', '::1', 'localhost'):
        raise RuntimeError('External network is disabled for local tests.')
    return original_connect(self, address)
socket.socket.connect = local_only
original_lookup = socket.getaddrinfo
def local_lookup(host, *args, **kwargs):
    if host not in (None, '127.0.0.1', '::1', 'localhost'):
        raise RuntimeError('External DNS is disabled for local tests.')
    return original_lookup(host, *args, **kwargs)
socket.getaddrinfo = local_lookup
if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='bankwise-suite-') as directory:
        os.environ['BANKWISE_DATABASE_PATH'] = str(Path(directory) / 'suite.sqlite3')
        os.environ['BANKWISE_DOCUMENTS_PATH'] = str(Path(directory) / 'documents')
        os.environ['BANKWISE_GROQ_CHAT_ENABLED'] = 'false'
        os.environ['BANKWISE_GROQ_API_KEY'] = 'synthetic-offline-test-key'
        os.environ['BANKWISE_GROQ_MODEL'] = 'synthetic-offline-model'
        sys.path.insert(0, str(root/'tests'))
        import test_sqlite_application  # establish its disposable engine before calculator imports
        suite = unittest.defaultTestLoader.discover(str(root/'tests'), pattern='test_*.py')
        result = unittest.TextTestRunner(verbosity=2).run(suite)
        from app.database.connection import engine
        engine.dispose()
        raise SystemExit(not result.wasSuccessful())
