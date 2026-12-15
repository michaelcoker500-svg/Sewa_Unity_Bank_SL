"""Launch only the local SQLite application; legacy cloud env files are unused."""
import os
from pathlib import Path
import secrets
import subprocess
import sys

backend = Path(__file__).resolve().parents[1]
environment = {key: value for key, value in os.environ.items()
               if not key.startswith(('SUPABASE_', 'VITE_SUPABASE_', 'PG')) and key != 'DATABASE_URL'}
if __name__ == '__main__':
    # All Uvicorn workers in this launch share one run ID; the next launcher
    # invocation receives a new one so prior browser sessions must sign in again.
    environment['BANKWISE_RUNTIME_ID'] = secrets.token_urlsafe(24)
    raise SystemExit(subprocess.call([sys.executable, '-m', 'uvicorn', 'app.main:app',
                                    '--host', '127.0.0.1', '--port', '8001'],
                                   cwd=backend, env=environment))
