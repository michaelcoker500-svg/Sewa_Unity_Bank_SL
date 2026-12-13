# BankWise final user-testing implementation report

## Current live configuration checkpoint: 13 December 2026

**VERIFIED:** native `backend/.env.sqlite.local` is now present, Git-ignored and loaded; its backend-only key works with real Groq. The misplaced key entry was cleared from `backend/sqlite.env.example`. Existing original backend/frontend credential files were preserved by the agent. Live website general education and real disposable-source RAG passed; see [live verification report](BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md). Earlier missing-key/disabled statements below are historical. The six original PDFs remain restricted and unpublished.


Date: 13 December 2026. Overall status: PARTIAL readiness for owner-led local user testing; not a claim of deployment readiness or complete live AI integration.

## Feature and evidence matrix

| Feature | Implementation | Automated/API evidence | Browser or active-library evidence | Remaining condition |
|---|---|---|---|---|
| Existing owner administrator | COMPLETE | VERIFIED privately: one active admin, identifier/role/password hash unchanged | Owner login NOT TESTED; synthetic admin login passed Chrome | Sign in with your original password |
| Synthetic staff/customer | COMPLETE | VERIFIED actual active SQLite login, me, dashboard matrix, draft exclusion, no-source answer, logout | Test roles passed isolated Chrome; actual tester passwords PENDING | Privately set both passwords using account report |
| Native sessions/authorization | COMPLETE | VERIFIED expiry, refresh, logout, session revocation, CSRF, 401/403, ownership, last-admin protection in isolated SQLite | VERIFIED Chrome restoration/portal routing | Not production security certification |
| Six original training PDFs | COMPLETE | VERIFIED active read-only check: six originals, 278 pages, 1,598 indexed chunks, exact source/private-copy hashes, text offsets and page references | VERIFIED actual library and admin preview; no duplicate import performed this task | All remain RESTRICTED/review, unpublished |
| RAG scope/citations | COMPLETE local extractive implementation | VERIFIED fixture answers/citations, retirement/revocation, classification and reader grants; actual new accounts correctly get no draft answers | VERIFIED Chrome approved fixture answers and original draft exclusion | Answers citing the active six originals PENDING independent approval/publication |
| Groq | COMPLETE adapter; BLOCKED live verification | Mocked provider tests VERIFIED, sanitised errors/timeout/consent handling | NOT TESTED live; enabled false, key absent | Configure backend privately, then explicitly test |
| Customer dashboard | COMPLETE local workflows | VERIFIED profiles, integer-cent simulations, saved calculators, support, notifications and own history | VERIFIED Chrome dashboard/form save-refresh, profile, documents, products, fees and calculators | Catalog contains labelled educational examples, not invented bank offers |
| Staff dashboard | COMPLETE available workflows | VERIFIED assigned-support customer lookup, support handling, permitted uploads, dashboard counts and role checks | VERIFIED Chrome staff routes/upload; actual active staff API dashboard 200 | Own notifications/profile/history are shared routes; no dedicated chronological staff activity screen beyond counts/history |
| Admin dashboard | COMPLETE available workflows | VERIFIED users/roles, last-admin, products/fees, reviews, audit/security, content and AI-question review | VERIFIED Chrome relevant routes, independent fixture approval and FAQ form | Actual six-source review needs a separately authorized independent administrator; none created automatically |
| Public/admin FAQ | COMPLETE | VERIFIED draft exclusion, category persistence, edit/revision protection, publish/unpublish and permissions | VERIFIED Chrome FAQ category/search and admin create/publish form | No actual FAQs seeded; owner must approve educational or source-verified answers |
| Public homepage/site | COMPLETE existing design retained | Build and API contracts VERIFIED | VERIFIED Chrome nine public pages, navigation and responsive workflow | Owner-approved bank facts/contact details remain PENDING |
| Environment isolation | COMPLETE safe audit | VERIFIED original four protected env hashes unchanged; native SQLite config; no frontend secrets | VERIFIED local startup and proxy | Live provider disabled; no credential file modified |

## Work performed this continuation

- Reverified the existing active import instead of importing again. All original PDFs and existing reviews/classifications were preserved.
- Added bounded local operator synthetic-account provisioning, with secure random in-memory verification credentials, actual session checks, collision rejection and idempotent repeats. Owner must choose usable test passwords privately; no password was invented for a handover sheet.
- Completed category/search controls in the existing FAQ/public-content screens. Categories use namespaced `AppSetting` metadata (`content-category:<content-id>`) saved in the same transaction as content and its existing revision check. Existing records default to General. No schema migration or new table was required. Search/category filters operate on the content already authorized by the backend. Public clients receive only published records.
- Added regression tests for provisioning, admin preservation, collisions and FAQ category/revision/publication behavior. Extended Chrome checks for actual FAQ search/category controls.
- Started the documented local launchers after no listeners were found. Backend health, frontend HTML and proxy/public-document exclusion returned 200. No unrelated process was stopped.

## Files created or modified

Implementation/tests: `backend/tools/prepare_test_accounts.py` (new), `backend/app/api/content.py`, `frontend/src/components/AdministrationWorkspaces.jsx`, `frontend/src/pages/PublicPages.jsx`, `tests/test_sqlite_application.py`, `tools/browser_smoke.mjs`.

Handover/evidence: `BANKWISE_ACCOUNT_SETUP_REPORT.md`, this report, `BANKWISE_CONTINUATION_VERIFICATION.md`, `BANKWISE_RAG_DOCUMENT_STATUS.md`, `BANKWISE_ENVIRONMENT_AUDIT_REPORT.md`, `BANKWISE_REMAINING_ISSUES.md`, `BANKWISE_VERIFICATION_RESULTS.json`, regenerated `BANKWISE_ACTIVE_RAG_VERIFICATION.json` through its read-only verifier. Private account reports, logs, process IDs and backup remain under ignored data/history paths.

## Test commands and results

- `npm --prefix frontend test`: VERIFIED, 9 passed, 0 failed; mocked fetch contracts.
- `npm --prefix frontend run lint`: VERIFIED, exit 0, zero warnings/errors.
- `npm --prefix frontend run build`: VERIFIED, Vite 7.3.8, production build 6.00 seconds.
- `node tools/browser_smoke.mjs`: VERIFIED, actual Chrome + FastAPI + Vite + disposable SQLite, all workflow assertions passed, including FAQ search/category, transaction form reload, staff upload and independent publication. No owner account/original document was published by this test.
- `backend/.venv/Scripts/python.exe tools/verify_active_library.py`: VERIFIED after account creation, actual active SQLite opened read-only; 6 / 278 / 1,598 and private boundaries passed.
- `backend/.venv/Scripts/python.exe backend/tools/prepare_test_accounts.py --create`: VERIFIED actual active SQLite staff/customer login/me/role matrix/no-source answers/logout. Not a mock or disposable database.
- `backend/.venv/Scripts/python.exe tools/run_tests.py`: VERIFIED final rerun after active account setup: 66 passed, 0 failed/errors, 43.056 seconds. Log: `history/USER_TESTING_BACKEND_TESTS.log`. Network denied, real disposable SQLite/parsers/API and mocked external provider.
- `git diff --check`: VERIFIED, exit 0.

Notices retained: Starlette/httpx TestClient deprecation and Node experimental VM modules notice. Neither was hidden or relabelled as a production guarantee.

## Start and use BankWise

Run these in two PowerShell terminals from the project root. If already running, use the existing instance instead of starting a duplicate.

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
npm --prefix frontend run dev
```

Frontend: http://127.0.0.1:5173 ; API health: http://127.0.0.1:8001/api/health . Login identifiers and secure password steps are in `BANKWISE_ACCOUNT_SETUP_REPORT.md`.

For RAG, inspect originals in the internal library. The uploader cannot approve their own upload. Arrange a separately authorized reviewer through the existing user-management workflow; this task did not create another administrator or change approval rules. Review each source and audience explicitly before publication. RESTRICTED publication still needs explicit reader grants for non-admin access. Do not publish private sources PUBLIC merely to make a demo answer appear.

Before approval, ask "What are the personal loan requirements?": an honest unavailable-source response with no citations is expected. After independently approved permitted publication, use a question grounded in the actual source and check document title/page/version against the PDF. Ask an unrelated question and confirm no inferred policy is returned. The assistant currently returns cited source extracts locally; it does not claim external synthesis when Groq is disabled.

Groq setup, if desired: privately set `BANKWISE_GROQ_API_KEY` and `BANKWISE_GROQ_CHAT_ENABLED=true` in optional `backend/.env.sqlite.local`; optional `BANKWISE_GROQ_MODEL`. Do not paste the key in chat or put it in frontend/Git. No live request was performed. Only approved PUBLIC evidence can be sent externally, with user consent; private training extracts remain local.

## Remaining limitations and exact next actions

1. Privately set the two synthetic passwords, then sign in to all three portals; owner-admin credentials were not requested or reset.
2. Independently review the six originals and intended reader scopes. Active six-source answer/citation testing is PENDING that authorized publication; index/citation metadata and draft exclusion are VERIFIED.
3. Approve actual bank information/FAQ/contact content before entering it; no false facts or public seed answers were added.
4. Configure Groq only if you want external synthesis, then test a live approved-public-source answer; live provider is BLOCKED/NOT TESTED.
5. Dedicated staff chronological activity, OCR/legacy DOC, deployed TLS/secure cookies, backup recovery exercises, disk ACL/encryption validation, exhaustive accessibility and production hardening remain PENDING/NOT TESTED. Current storage is inside a OneDrive workspace: move private data/backups to an owner-controlled non-synced location before handling any sensitive data.

No Supabase/PostgreSQL connection, remote SQL, cloud user creation, document publication, owner password reset, original environment edit, real deposit/transfer or lending decision was performed. SQLite account/session/question/audit records were written only as authorized synthetic local operations; this was not a read-only task overall.
