# BankWise AI assistant and RAG repair report

## Current live configuration checkpoint: 13 December 2026

**VERIFIED:** native `backend/.env.sqlite.local` is now present, Git-ignored and loaded; its backend-only key works with real Groq. The misplaced key entry was cleared from `backend/sqlite.env.example`. Existing original backend/frontend credential files were preserved by the agent. Live website general education and real disposable-source RAG passed; see [live verification report](BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md). Earlier missing-key/disabled statements below are historical. The six original PDFs remain restricted and unpublished.


Date: 13 December 2026. **Overall: BLOCKED for live answers from the active six originals and live Groq synthesis.** Local repairs and isolated end-to-end source/citation tests are COMPLETE AND VERIFIED. Interface loading alone is not counted as completion.

## Original cause and actual request trace

The reported response was reproduced against the running FastAPI application. The active database contains six originals, 278 pages and 1,598 indexed chunks, but **zero published versions**. Every original remains RESTRICTED, processing ready, awaiting review. All six were uploaded by the current sole administrator. That administrator cannot independently approve their own uploads under the existing security rules.

A question follows `AiBankingChatPage.handleSendMessage()` -> `api.askAssistant()` -> same-origin `/api/chat/ask` with session cookies -> `ask_assistant()` -> `library.retrieve()` -> SQLite FTS with publication/access filters. The filters correctly exclude every draft, including for administrators. Consequently `matches` is empty and the endpoint returns an honest unavailable-source answer. The question is recorded for administrator review. Groq is not invoked when no evidence is eligible. This is a knowledge-publication blocker, not evidence of failed PDF extraction, missing chunks or a rejected Groq request.

A second verified blocker: active `BANKWISE_GROQ_CHAT_ENABLED` is false, the active `BANKWISE_GROQ_API_KEY` is absent, and optional `backend/.env.sqlite.local` does not exist. Original legacy environment files are intentionally ignored; no credential was copied from them.

The running backend initially lacked the new status route because it was still serving earlier source. Only its previously recorded, verified BankWise launcher/process tree was reloaded; current direct and Vite-proxied HTTP requests now reach the repaired implementation. No unrelated process was stopped.

## Repairs and files changed

| File | Change |
|---|---|
| `backend/app/documents/library.py` | Added `eligible_sources()` using the same audience/publication/processing/archive/KYC constraints as retrieval. No permission or publication rule weakened. |
| `backend/app/api/routes.py` | Added `/api/chat/status`: scoped eligible-source counts; draft count/provider configuration details only for administrators. Answers distinguish no accessible approved sources from no matching text. Provider errors use explicit safe codes/messages; no fabricated success. |
| `frontend/src/services/api.js` | Added status request and allowlisted assistant error mapping. Arbitrary backend/provider response bodies are not shown. Corrected general request-rate wording. Existing cookies, timeout, 401 handling and API contracts preserved. |
| `frontend/src/pages/AiBankingChatPage.jsx` | Added source-availability notice, administrator review link, clear local-versus-external synthesis state, retry action, double-submit guard, long-question validation, clipboard error handling and clean New Chat reset. Disabled unavailable external synthesis; kept sources/citations and existing design. |
| `frontend/src/App.jsx` | Keyed chat by signed-in user identity so conversation state is remounted when identity changes. Backend session/ownership remains the authority. |
| `tests/test_sqlite_application.py` | Added status privacy/scope tests, draft-versus-no-match tests, question validation/index-error tests, missing-key and sanitized provider failures. Updated the old timeout assertion to verify the new safe structured error. |
| `tests/frontend_api.test.mjs` | Added status endpoint and safe provider-error contract tests. |
| `tools/browser_smoke.mjs` | Added actual chat-form send, network interruption, retry, New Chat, staff/admin status, customer/public citation rendering and chat mobile/desktop checks. |

Documentation/evidence updated: this report, latest checkpoints in continuation/RAG/remaining-issues reports, `BANKWISE_VERIFICATION_RESULTS.json`, and read-only verifier output `BANKWISE_ACTIVE_RAG_VERIFICATION.json`. Safe pre-edit source snapshot and diagnostics/test logs are under ignored `history/`; no credential environment file was included.

## Status by capability

| Capability | Required status | Evidence / limit |
|---|---|---|
| Root-cause diagnosis | COMPLETE AND VERIFIED | Actual active SQL read-only catalog/record checks plus running HTTP status/question/proxy checks. No published sources; Groq not reached. |
| Six-source storage/extraction/index | COMPLETE AND VERIFIED | Active read-only verifier passed again: exact originals/private-copy hashes, text hash, every chunk/page offset, FTS counts, citation metadata, admin preview and draft exclusion. |
| Search and cited local answers | COMPLETE AND VERIFIED | Real FastAPI/SQLite and Chrome tests with independently approved disposable fixtures return permitted passages and render real document title/page citations. These are not proof that active draft originals can answer. |
| Active original-document answers | BLOCKED | Requires independent review and explicit publication. No original was approved, published, reclassified, reprocessed or given new readers. |
| Permission boundaries | COMPLETE AND VERIFIED | Automated role/classification/grant/revocation/ownership checks and Chrome fixture workflows; active original drafts excluded for all policy probes. Public status exposes no draft count/title. |
| Sending/loading/retry/New Chat/errors | COMPLETE AND VERIFIED | Actual Chrome form -> FastAPI, intentional blocked request, visible connection error, successful retry, honest no-source response and cleared conversation. Provider error classes additionally mocked. |
| Public/customer/staff/admin experiences | COMPLETE AND VERIFIED in isolated tests | All-role Chrome/API sessions passed using disposable synthetic fixtures. Actual active public HTTP request also passed. Existing active staff/customer/owner-admin password logins were NOT retested this task; no passwords were requested or reset. Prior account verification remains in its own report. |
| Groq adapter/API format | COMPLETE AND VERIFIED locally | Existing SDK adapter retained: bounded input/history, 20-second timeout, max_retries=0, bounded output, safe errors and client cleanup. Unit tests mock the provider; no live key tested. |
| Live Groq including invalid-key/model/network behavior | BLOCKED | No active key and feature disabled. Missing key, rejected key, timeout, rate limit, connection/provider/invalid-response paths tested with mocks. No actual external provider request occurred. |
| FAQ separation/category/search | COMPLETE AND VERIFIED | Existing FAQ create/edit/publish/unpublish/category/revision protections pass backend tests; category/search/admin form pass Chrome. FAQ content is not inserted into PDF retrieval or labelled as a PDF citation. No new FAQs seeded. |
| Full production readiness | BLOCKED | Local educational use only; independent content review, real operator login, live provider validation if enabled, deployment security and owner testing remain outstanding. |
| OCR / legacy binary DOC / semantic embeddings | NOT IMPLEMENTED | Existing PDF text/DOCX extraction and SQLite FTS lexical retrieval retained. No claim of OCR or vector retrieval. |

No feature is labelled FIXED BUT NOT LIVE-VERIFIED to imply a missing real provider test passed. Code repairs were tested locally; the explicitly blocked external/live-original portions remain BLOCKED.

## Documents awaiting independent review

| Actual original filename (also title/reference) | Pages | Chunks | Classification | Publication / processing |
|---|---:|---:|---|---|
| SUB-FEE-004 Banking Fees, Charges and Commissions Schedule.pdf | 35 | 215 | RESTRICTED | review / ready |
| SUB-LOAN-002 Personal Loan Policy and Procedures.pdf | 44 | 245 | RESTRICTED | review / ready |
| SUB-LOAN-003 SME and Commercial Banking Loan Policy.pdf | 47 | 251 | RESTRICTED | review / ready |
| SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.pdf | 49 | 296 | RESTRICTED | review / ready |
| SUB-OPS-005 Customer Account Opening and KYC Procedures Manual.pdf | 51 | 345 | RESTRICTED | review / ready |
| SUB-PROD-001 Retail Banking Products and Services Handbook.pdf | 52 | 246 | RESTRICTED | review / ready |

All originals remain in `docs/`, with matching private stored copies. Their complete hashes and actual version IDs are in `BANKWISE_RAG_DOCUMENT_STATUS.md` / `BANKWISE_ACTIVE_RAG_VERIFICATION.json`. No reimport or duplicate original was created.

## Groq configuration and evidence

Configure only the native backend file `backend/.env.sqlite.local` privately, if desired. Required names: `BANKWISE_GROQ_API_KEY` and `BANKWISE_GROQ_CHAT_ENABLED=true`; optional `BANKWISE_GROQ_MODEL`. Do not overwrite existing environment files, put keys in frontend/Git, or send them in chat. No environment file was modified by this repair.

The existing default model identifier is `openai/gpt-oss-20b`; Groq's [official model documentation](https://console.groq.com/docs/model/openai/gpt-oss-20b) currently lists it and the chat-completions format used by the integration. This documentation check does not verify an installation's credentials, model access, quota or live response.

Groq is optional for local evidence extracts. The external synthesis path requires eligible approved PUBLIC evidence and explicit user consent. Staff/admin/RESTRICTED extracts stay local. Adding a key alone will not make unreviewed documents eligible. No secret, password, token or connection string is printed here or returned by the diagnostic/status API.

## Tests executed and failures disclosed

| Command/check | Result | Scope |
|---|---|---|
| `.\backend\.venv\Scripts\python.exe tools/run_tests.py` | 69 passed, 0 failed/errors, 52.948 seconds | Outbound network denied; disposable SQLite, real routes/parsers, mocked provider. Log: `history/AI_REPAIR_BACKEND_TESTS.log`. |
| `npm --prefix frontend test` | 11 passed, 0 failed | Mocked-fetch contract tests, including safe provider messages and new status route. |
| `npm --prefix frontend run lint` | Exit 0, zero warnings/errors | Final source; rerun after changes. |
| `npm --prefix frontend run build` | Passed, Vite 7.3.8, 6.70 seconds | Production assets built successfully; not live Groq evidence. |
| `node tools/browser_smoke.mjs` | Final run passed | Real Chrome/Vite/FastAPI/disposable SQLite; public/customer/staff/admin sessions; chat form/error/retry/reset; independent fixture approval; public/customer title/page citations; mobile/desktop; FAQs and existing portals. |
| `tools/verify_active_library.py` | Passed | Actual configured active SQLite opened read-only: 6 documents / 278 pages / 1,598 chunks and private boundaries. |
| Running backend + frontend proxy | Passed | Actual `/api/chat/status`, anonymous `/api/chat/ask` and Vite proxy: 200, zero approved available sources, `reason=no_accessible_sources`, zero citations. |
| `git diff --check` | Passed | Source whitespace check. |

Failures during verification were corrected, not hidden: an initial browser test had an escaped-selector syntax error; an expanded citation assertion initially used case-sensitive text despite CSS uppercase rendering. Both were test-harness defects, corrected before the final passing run. A PowerShell process-stop call failed during source reload; a subsequent verified-ownership Python reload succeeded. No backend/frontend unit test failed in this repair run. Library notices remain: Starlette/httpx TestClient deprecation and Node experimental VM-module notice.

Actual existing-account browser passwords, real provider requests, live provider answer quality and answers from the active six originals after publication were NOT TESTED. Configuration/status checks are not a substitute for these tests.

## Exact owner actions to unblock answers

1. Open http://127.0.0.1:5173/chat and start **New Chat**. Old stored unavailable responses are historical; new requests show the source-availability explanation.
2. Sign in with the existing administrator; open **Document Approval** (`/admin/approvals`) or follow the new review link. All six currently await review. You can inspect the originals/chunks but cannot approve your own uploads.
3. Designate a different authorized administrator/person through the existing user-management workflow for independent content review. This task did not create/promote anyone, reset passwords or change last-admin protection. Do not create another account merely to self-approve.
4. The independent reviewer must assess each document and audience, then explicitly Approve and Publish if appropriate. Keep internal training internal. RESTRICTED sources additionally require explicitly selected readers for non-admin access; publication alone does not grant staff/customer access. Do not make the six PUBLIC simply to populate the anonymous assistant.
5. Public questions require separately approved information explicitly published as PUBLIC. If no source is suitable, the public assistant must continue honestly reporting that approved information is unavailable.
6. After review, ask a question grounded in an approved, permitted source; verify returned title/page against the original PDF. Ask an unrelated question; check honest no-match behavior. Verify public/customer/staff/admin boundaries again using your actual accounts.
7. Only if desired, configure Groq privately as above, restart the backend, opt in to external synthesis for an approved PUBLIC source, then run a genuine provider request. Until it succeeds, live Groq stays BLOCKED, not verified.

The documented local commands remain:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
npm --prefix frontend run dev
```

Both local services are available at the time of verification; avoid starting duplicates. Refresh the browser to load the current chat component.

No Supabase/PostgreSQL connection, account/password change, schema migration, original PDF change, document permission/publication change or original environment edit was performed. One anonymous diagnostic question was intentionally recorded in the active database, as normal application behavior, for the end-to-end HTTP test. This remains an educational simulation with no real money, lending decisions or customer banking data.
