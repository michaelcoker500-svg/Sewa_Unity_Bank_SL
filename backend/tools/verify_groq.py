"""Sanitized configuration check; --live explicitly permits one Groq completion.

Never reads example files, prints credentials/provider text or accesses SQLite.
"""
import argparse
import json
import logging
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.ai.groq_service import GroqServiceError, generate_answer

ERROR_CODES = {'not_configured', 'invalid_configuration', 'invalid_input', 'sdk_unavailable',
               'invalid_response', 'rate_limited', 'authentication_failed', 'model_unavailable',
               'timeout', 'connection_error', 'provider_error'}


def diagnose(settings, live=False):
    present = bool(settings.groq_api_key and settings.groq_api_key.get_secret_value().strip())
    result = {'configuration_present': present, 'feature_enabled': settings.groq_chat_enabled,
              'request_attempted': False, 'connection': 'NOT TESTED', 'model_completion': 'NOT TESTED'}
    if not present or not settings.groq_chat_enabled:
        return {**result, 'status': 'BLOCKED', 'error_category': 'not_configured' if not present else 'feature_disabled'}
    if not live:
        return {**result, 'status': 'COMPLETE', 'next_action': 'Use --live to permit one minimal provider request.'}
    result['request_attempted'] = True
    try:
        answer = generate_answer(api_key=settings.groq_api_key.get_secret_value(), model=settings.groq_model,
                                 history=[], question='In one sentence, explain what an educational banking simulation is. Do not make claims about a particular bank.')
        if not isinstance(answer, str) or not answer.strip():
            raise GroqServiceError('invalid_response')
        return {**result, 'status': 'VERIFIED', 'connection': 'PASS', 'model_completion': 'PASS'}
    except GroqServiceError as error:
        return {**result, 'status': 'BLOCKED', 'connection': 'FAIL',
                'error_category': error.code if error.code in ERROR_CODES else 'provider_error'}
    except Exception:
        return {**result, 'status': 'BLOCKED', 'connection': 'FAIL', 'error_category': 'provider_error'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    logging.disable(logging.CRITICAL)  # Provider/HTTP debug logging must not emit credentials.
    try:
        from app.core.config import settings
        result = diagnose(settings, args.live)
    except Exception:
        result = {'status': 'BLOCKED', 'request_attempted': False, 'error_category': 'configuration_error'}
    print(json.dumps(result, indent=2))
    return 2 if result['status'] == 'BLOCKED' else 0


if __name__ == '__main__':
    raise SystemExit(main())
