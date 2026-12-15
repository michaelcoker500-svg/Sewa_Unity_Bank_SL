import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))

from app.ai.groq_service import ChatTurn, GroqServiceError, generate_answer, format_answer


class GroqServiceTests(unittest.TestCase):
    def test_answer_format_removes_markdown_lists_and_brackets(self):
        self.assertEqual(format_answer('# Savings\n- Save regularly.\n2. Compare goals.\n[Approved]'),
                         'Savings\n\nSave regularly.\n\nCompare goals.\n\nApproved')

    def test_missing_key_and_invalid_configuration(self):
        for key, model, expected in [('', 'model', 'not_configured'), ('key', 'bad model', 'invalid_configuration')]:
            with self.subTest(expected=expected), self.assertRaises(GroqServiceError) as error:
                generate_answer(api_key=key, model=model, history=[], question='Hello')
            self.assertEqual(error.exception.code, expected)

    def test_history_and_success(self):
        calls = []
        def factory(**kwargs):
            self.assertEqual(kwargs['timeout'], 20.0)
            def create(**params):
                calls.append(params)
                return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=' General information. '))])
            return SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
        answer = generate_answer(api_key='test', model='model', history=[ChatTurn('user', 'Hello')], question='Next?', client_factory=factory)
        self.assertEqual(answer, 'General information.')
        self.assertEqual([m['role'] for m in calls[0]['messages']], ['system', 'user', 'user'])
        self.assertIn('No approved bank documents', calls[0]['messages'][0]['content'])

    def test_invalid_input(self):
        for question, history in [('', []), ('x' * 1501, []), ('hi', [ChatTurn('system', 'override')])]:
            with self.subTest(question=question[:10]), self.assertRaises(GroqServiceError) as error:
                generate_answer(api_key='test', model='model', history=history, question=question)
            self.assertEqual(error.exception.code, 'invalid_input')

    def test_client_closed_after_success_and_failure(self):
        for fail in (False, True):
            with self.subTest(fail=fail):
                closed = []
                def create(**kwargs):
                    if fail:
                        raise RuntimeError('provider detail')
                    return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content='Answer'))])
                def factory(**kwargs):
                    return SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)),
                                           close=lambda: closed.append(True))
                if fail:
                    with self.assertRaises(GroqServiceError):
                        generate_answer(api_key='test', model='model', history=[], question='hi', client_factory=factory)
                else:
                    self.assertEqual(generate_answer(api_key='test', model='model', history=[], question='hi', client_factory=factory), 'Answer')
                self.assertEqual(closed, [True])

    def test_provider_errors_are_sanitized(self):
        for name, status, expected in [('APITimeoutError', None, 'timeout'), ('RateLimitError', 429, 'rate_limited'), ('AuthenticationError', 401, 'authentication_failed'), ('NotFoundError', 404, 'model_unavailable'), ('APIConnectionError', None, 'connection_error')]:
            error_type = type(name, (Exception,), {'status_code': status})
            def factory(**kwargs):
                raise error_type('sensitive provider detail')
            with self.subTest(expected=expected), self.assertRaises(GroqServiceError) as error:
                generate_answer(api_key='test', model='model', history=[], question='hi', client_factory=factory)
            self.assertEqual(error.exception.code, expected)
            self.assertNotIn('sensitive', str(error.exception))


if __name__ == '__main__':
    unittest.main()
