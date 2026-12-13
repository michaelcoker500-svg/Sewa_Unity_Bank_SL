"""Mocked diagnostic tests; no real provider credentials or network."""
from types import SimpleNamespace
from unittest.mock import patch
import unittest
from pathlib import Path
import tempfile
from dotenv import dotenv_values
from pydantic import SecretStr
from tools.verify_groq import diagnose
from app.ai.groq_service import GroqServiceError


class GroqDiagnosticTests(unittest.TestCase):
    def settings(self, key='synthetic-only', enabled=True):
        return SimpleNamespace(groq_api_key=SecretStr(key) if key else None,
                               groq_chat_enabled=enabled, groq_model='synthetic-model')

    def test_missing_key_disabled_feature_and_default_never_call_provider(self):
        with patch('tools.verify_groq.generate_answer') as provider:
            for settings in (self.settings(key=''), self.settings(enabled=False), self.settings()):
                result = diagnose(settings)
                self.assertFalse(result['request_attempted'])
                self.assertNotIn('synthetic-only', str(result))
            self.assertEqual(diagnose(self.settings(), live=False)['connection'], 'NOT TESTED')
            provider.assert_not_called()

    def test_success_requires_completion_and_does_not_echo_output(self):
        with patch('tools.verify_groq.generate_answer', return_value='Private provider response') as provider:
            result = diagnose(self.settings(), live=True)
            self.assertEqual(result['status'], 'VERIFIED')
            self.assertEqual(result['model_completion'], 'PASS')
            self.assertNotIn('Private', str(result))
            self.assertNotIn('synthetic-only', str(result))
            provider.assert_called_once()

    def test_failures_are_sanitized_and_not_success(self):
        for error in (GroqServiceError('authentication_failed'), GroqServiceError('timeout'), RuntimeError('private credential detail')):
            with patch('tools.verify_groq.generate_answer', side_effect=error):
                result = diagnose(self.settings(), live=True)
                self.assertEqual(result['status'], 'BLOCKED')
                self.assertEqual(result['connection'], 'FAIL')
                self.assertNotIn('private', str(result))

    def test_private_setup_preserves_other_settings_and_leaves_no_temporary_file(self):
        from tools.configure_groq import save_configuration
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / '.env.sqlite.local'
            path.write_text('BANKWISE_DATABASE_PATH=unchanged.sqlite3\n# preserve\nOTHER_SETTING=unchanged\n', encoding='utf-8')
            save_configuration(path, 'synthetic-only-credential123')
            values = dotenv_values(path)
            self.assertEqual(values['BANKWISE_DATABASE_PATH'], 'unchanged.sqlite3')
            self.assertEqual(values['OTHER_SETTING'], 'unchanged')
            self.assertEqual(values['BANKWISE_GROQ_CHAT_ENABLED'], 'true')
            self.assertEqual(values['BANKWISE_GROQ_API_KEY'], 'synthetic-only-credential123')
            self.assertEqual(list(Path(directory).iterdir()), [path])

    def test_private_setup_rejects_invalid_key_without_creating_file(self):
        from tools.configure_groq import save_configuration
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / '.env.sqlite.local'
            with self.assertRaises(ValueError):
                save_configuration(path, 'not a key\n')
            self.assertFalse(path.exists())
