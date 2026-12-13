import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from pydantic import ValidationError
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from app.core.config import Settings

class LocalConfigurationTests(unittest.TestCase):
    def test_legacy_cloud_configuration_cannot_select_database(self):
        with patch.dict(os.environ, {'DATABASE_URL':'postgresql://invalid.invalid/unusable', 'SUPABASE_URL':'https://invalid.invalid'}, clear=False):
            local = Settings(_env_file=None)
            self.assertNotIn('://', local.database_path)
            self.assertIn(Path(local.database_path).suffix, ('.db','.sqlite','.sqlite3'))

    def test_database_rejects_network_or_cloud_urls(self):
        for value in ('postgresql://invalid.invalid/unusable', 'sqlite:///test.db', '//invalid/share/test.db', '\\\\invalid\\share\\test.db', 'test.txt'):
            with self.subTest(value=value), self.assertRaises(ValidationError):
                Settings(database_path=value, _env_file=None)

    def test_session_lifetime_is_bounded(self):
        for hours in (0,25):
            with self.assertRaises(ValidationError): Settings(session_hours=hours, _env_file=None)

    def test_only_new_local_env_file_is_declared(self):
        self.assertEqual(Path(Settings.model_config['env_file']).name, '.env.sqlite.local')
        self.assertEqual(Settings.model_config['env_prefix'], 'BANKWISE_')

    def test_private_data_cannot_be_written_into_frontend(self):
        public = Path(__file__).resolve().parents[1] / 'frontend/public'
        with self.assertRaises(ValidationError):
            Settings(database_path=str(public/'private.sqlite3'), _env_file=None)
        with self.assertRaises(ValidationError):
            Settings(documents_path=str(public), _env_file=None)
        with self.assertRaises(ValidationError):
            Settings(documents_path='//invalid/share', _env_file=None)
