"""Local-only settings. Legacy cloud .env files are never read."""
from pathlib import Path
from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
BACKEND = Path(__file__).resolve().parents[2]
class Settings(BaseSettings):
    app_name: str = 'BankWise educational banking'
    database_path: str = str(BACKEND / 'data/bankwise.sqlite3')
    documents_path: str = str(BACKEND / 'data/documents')
    frontend_origin: str = 'http://127.0.0.1:5173'
    cookie_secure: bool = False
    session_hours: int = 8
    admin_only_mode: bool = True
    groq_chat_enabled: bool = False
    groq_api_key: SecretStr | None = None
    groq_model: str = 'openai/gpt-oss-20b'
    model_config = SettingsConfigDict(env_prefix='BANKWISE_', env_file=BACKEND / '.env.sqlite.local', extra='ignore', hide_input_in_errors=True)
    @field_validator('database_path')
    @classmethod
    def local_database(cls, value):
        if '://' in value or value.startswith(('\\\\', '//')) or Path(value).suffix not in ('.db', '.sqlite', '.sqlite3'):
            raise ValueError('Use a local SQLite file, not a server URL or network share.')
        if Path(value).expanduser().resolve().is_relative_to(BACKEND.parent / 'frontend'):
            raise ValueError('Database files must stay outside the frontend directory.')
        return str(Path(value).expanduser().resolve())
    @field_validator('documents_path')
    @classmethod
    def private_documents(cls, value):
        if '://' in value or value.startswith(('\\\\', '//')):
            raise ValueError('Use a private local document directory, not a network share.')
        path = Path(value).expanduser().resolve()
        if path.is_relative_to(BACKEND.parent / 'frontend'):
            raise ValueError('Private files must stay outside the frontend directory.')
        return str(path)
    @field_validator('session_hours')
    @classmethod
    def bounded_session(cls, value):
        if not 1 <= value <= 24: raise ValueError('Session lifetime must be 1-24 hours.')
        return value
settings = Settings()
