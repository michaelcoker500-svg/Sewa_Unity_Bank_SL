"""Run interactively in your own terminal. Never pass the key as an argument."""
from getpass import getpass
from pathlib import Path
import re
import tempfile
import os
from dotenv import dotenv_values, set_key

PRIVATE_FILE = Path(__file__).resolve().parents[1] / '.env.sqlite.local'


def save_configuration(path, key):
    if not re.fullmatch(r'[A-Za-z0-9_-]{20,512}', key):
        raise ValueError('Invalid credential format; no configuration saved.')
    if path.is_symlink():
        raise ValueError('Refusing a redirected configuration file.')
    before = path.read_bytes() if path.exists() else b'# Private native backend configuration. Never commit this file.\n'
    temporary = None
    try:
        # Replace once, after both updates succeed. No backup containing a key.
        with tempfile.NamedTemporaryFile(prefix='.env.sqlite.local.', suffix='.tmp', dir=path.parent, delete=False) as output:
            temporary = Path(output.name)
            output.write(before)
        set_key(str(temporary), 'BANKWISE_GROQ_API_KEY', key)
        set_key(str(temporary), 'BANKWISE_GROQ_CHAT_ENABLED', 'true')
        # Refuse overwriting a simultaneous edit from another editor.
        if path.exists() and path.read_bytes() != before:
            raise ValueError('Configuration changed during setup; retry privately.')
        os.replace(temporary, path)
    finally:
        if temporary and temporary.exists():
            temporary.unlink()


def main():
    try:
        if PRIVATE_FILE.exists():
            existing = dotenv_values(PRIVATE_FILE).get('BANKWISE_GROQ_API_KEY')
            if existing and existing.strip():
                if input('A key is already configured. Type REPLACE to replace it, or press Enter to cancel: ') != 'REPLACE':
                    print('Cancelled. Existing configuration preserved.')
                    return 0
        key = getpass('Replacement Groq API key (hidden; never paste into chat): ')
        if key != getpass('Confirm key (hidden): '):
            print('Keys do not match. No configuration changed.')
            return 2
        save_configuration(PRIVATE_FILE, key)
        print('Saved privately to backend/.env.sqlite.local; Groq enabled. No cloud request was made. Other settings preserved.')
        return 0
    except (EOFError, KeyboardInterrupt):
        print('Cancelled. No key displayed.')
        return 2
    except Exception:
        print('Configuration could not be saved safely. No credential details displayed.')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
