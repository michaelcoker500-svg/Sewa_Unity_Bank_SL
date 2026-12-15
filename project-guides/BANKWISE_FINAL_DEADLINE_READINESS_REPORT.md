# BankWise final deadline readiness report

Review date: 13 December 2026, Africa/Freetown. Submission: Monday, 14 December 2026.

## Decision

**VERIFIED for a controlled local educational demonstration of the tested workflows. PENDING final owner rehearsal.** This is not a claim of production security certification, real banking functionality, physical speech verification or approved answers from the six unreviewed PDFs. No current backend/frontend/build/lint/Chrome failures remain in the final runs.

## Architecture and baseline

**VERIFIED:** React/Vite communicates with same-origin FastAPI `/api`; native HttpOnly cookie sessions and backend role/ownership checks; active SQLite; private local files outside the frontend; backend-only Groq adapter. Current frontend graph inspection found 45 reachable modules and zero cloud SDK imports or demo-data service imports; backend runtime has no Supabase/Psycopg driver imports. Startup does not use remote PostgreSQL or Supabase. Historical `supabase.js`, old demo-data files and nested project copies remain preserved and inactive. No historical file was deleted merely for its name.

**VERIFIED / intentional simulation:** existing SQLite catalogue records `educational-savings` and `educational-simulation` remain explicitly educational. The ledger shows saved simulated transactions; no real-money feature was added. No runtime error silently swaps in a demo dataset. The customer dashboard's hardcoded 8.5% example yield was removed; no replacement bank rate was invented. About/contact/catalog facts still require owner-approved content where unavailable.

Inspected the previous public-website, document-publishing and SQLite-v3 reports, current route/client/auth/document/Groq/notification/audit code and runtime import graph. All existing uncommitted work was retained. Pre-stage runtime source only was preserved in `history/PRE_DEADLINE_STABILIZATION_SOURCE.zip`; credentials, environments, database and original documents are excluded. This does not claim a line-by-line audit of every historical repository copy.

## Role workflow checks

| Role/workflow | Status / scope |
|---|---|
| Customer registration/login/logout/session restoration/dashboard/profile | VERIFIED through isolated FastAPI tests and real Chrome. Actual ledger/profile operations, native auth and owned records, not frontend-only role mocks. |
| Customer products/fees/public files/contact/assistant | VERIFIED in APIs/Chrome; empty original-file library is correct while sources await publication. |
| Staff invitation/signup/login/logout/dashboard | VERIFIED: real invitation redemption into a synthetic staff account, no customer simulation account created, no client-selected privilege. Expired/revoked/reused/concurrent redemption and role-injection attempts covered. |
| Staff documents and staff-only AI | VERIFIED: API audience tests plus real Groq using a disposable STAFF source. Customer/anonymous exclusions passed. |
| Admin login/users/documents/contact/products/fees/About/publication | VERIFIED in isolated role sessions and Chrome. Last-admin and stale/concurrent role replacement checks remain; uploader cannot approve/publish own upload. Actual owner-password login NOT TESTED. |
| Role escalation / cross-customer requests | VERIFIED denied through backend tests. Registration/profile cannot accept authoritative roles; admin operations require backend authorization; conversation/notification/progress ownership is enforced. |
| All visible actions exhaustively across every state/browser | NOT TESTED exhaustively. Major public forms, primary navigation, protected portals and new actions passed the smoke workflow; no claim of exhaustive interaction or accessibility certification. |

## Stability and requested additions

**COMPLETE / VERIFIED locally:** optional voice input with explicit activation/disclosure, editable transcription, cancellation and typing fallback; optional local spoken responses with pause/resume/stop; automatic speech defaults off. Written answers remain available. A per-conversation Groq opt-in already persisted across questions; no per-question administrator approval or confirmation dialog was added. Configuration is operator-controlled, and missing keys remain a safe unavailable response.

**COMPLETE / VERIFIED locally:** owner-scoped notification centre with categories/read status/timestamps/read-all, real publication/support/contact events, current-permission/withdrawal filtering; financial education with eight clearly hypothetical lessons/quizzes/private saved reading and progress; bounded paginated public global search; audit identity/details rendering; conversation rename and list pagination; feedback controls and stop-waiting; dashboard recent real notifications/history/saved-learning shortcuts. Details and limitations are in `BANKWISE_PLATFORM_QUALITY_REPORT.md` and `BANKWISE_VOICE_AI_IMPLEMENTATION_REPORT.md`.

**Important reliability correction:** previously only successful anonymous answers contributed to the question limit; authenticated and failed-provider attempts could escape it. All assistant attempts now consume a serialized existing LoginAttempt namespace before provider work: anonymous20 / authenticated30 per ten minutes. This does not change account roles/authentication. Failed-provider quota consumption is regression-tested. Provider timeout20s, UI deadline30s, no silent success, no automatic duplicate retry. Stop waiting cancels the browser request; it does not falsely promise to cancel provider/server execution or roll back a saved answer.

## Test evidence

| Verification actually run | Final status / result | Evidence |
|---|---|---|
| Offline backend `tools/run_tests.py` | VERIFIED: 96 tests passed in 92.808s. Disposable SQLite, outbound network disabled, mocked provider failure/security cases. | `history/DEADLINE_BACKEND_TESTS.log` |
| Frontend `npm --prefix frontend test` | VERIFIED: 20 tests passed, 0 failed. Includes real API-client contract tests and mocked browser speech API unit tests. | `history/DEADLINE_FRONTEND_TESTS.log` |
| Runtime lint | VERIFIED: zero warnings/errors from `oxlint src`. Historical nested project copies are not lint targets. | `history/DEADLINE_LINT.log` |
| Production build | VERIFIED: 1,635 modules, 8.35s; JS440.17kB/CSS87.23kB before gzip. | `history/DEADLINE_BUILD.log` |
| Chrome smoke | VERIFIED: real Chrome, isolated FastAPI/Vite/SQLite; 20+ portal routes, customer/staff/admin flows, contact/CMS/catalog/document lifecycle, education quiz/save, public search, notifications, mobile widths and keyboard controls, no unhandled browser exceptions. Speech APIs mocked only inside this fixture. | `history/DEADLINE_CHROME_TESTS.log` |
| Real Groq source synthesis | VERIFIED: actual provider calls with independently approved disposable PUBLIC, STAFF and ADMIN text documents; actual title/page citations and unauthorized-source exclusion. No original PDF published or sent. | `history/LIVE_GROQ_RAG_EVIDENCE.json`; command `tools/verify_live_rag.py --live` |
| Running website general AI | VERIFIED: actual 5173 ->8001 ->Groq anonymous Chrome request, explicit consent, HTTP200 and answer displayed. No document content sent. | `history/LIVE_GENERAL_ASSISTANT_BROWSER_EVIDENCE.json`, `history/AI_ASSISTANT_LIVE_PUBLIC.png` |
| Active original library | VERIFIED read-only: 6 originals, 278 pages, 1,598 chunks; original/private copy hashes, extracted text, page offsets, FTS and citation metadata. All still review/unpublished. | `BANKWISE_ACTIVE_RAG_VERIFICATION.json`; `tools/verify_active_library.py` |
| Active database / migration backup | VERIFIED: current schema3, both integrity checks ok, zero FK violations; backup schema2 as expected. Backup exists, is ignored and outside frontend. | `history/DEADLINE_DATABASE_ARCHITECTURE_CHECK.json` |
| Backup ACLs | VERIFIED limited check: directory and pre-v3 backup have zero Allow rules for Everyone, Authenticated Users or builtin Users; inherited ACLs. No encryption/OS hardening certification claimed. | `history/DEADLINE_BACKUP_ACL_CHECK.json` |
| Actual physical microphone, audio transcription service and audible playback | NOT TESTED: require owner testing with hardware/browser permission and an installed local English voice. Automated tests prove controls/state handling, not audible sound or recognition quality. | Manual checklist below |
| Owner accounts/password login | NOT TESTED this stage; owner passwords were not requested or reset. Role workflows use synthetic disposable accounts. | Active presence verified separately |

Final validation warnings are disclosed: Node experimental VM-module notice and FastAPI TestClient/httpx deprecation. Initial voice-hook lint warnings were corrected rather than disabled. A live-browser test selector initially failed after adding extra checkboxes; it was corrected to target the labelled Groq control, and the real request then returned200. These harness/initial findings are not hidden or reported as final passing results.

## Six originals and release gate

| Original | Pages | Chunks | Audience | Version status |
|---|---:|---:|---|---|
| SUB-FEE-004 Banking Fees, Charges and Commissions Schedule.pdf | 35 | 215 | PUBLIC | review / ready |
| SUB-LOAN-002 Personal Loan Policy and Procedures.pdf | 44 | 245 | RESTRICTED | review / ready |
| SUB-LOAN-003 SME and Commercial Banking Loan Policy.pdf | 47 | 251 | RESTRICTED | review / ready |
| SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.pdf | 49 | 296 | RESTRICTED | review / ready |
| SUB-OPS-005 Customer Account Opening and KYC Procedures Manual.pdf | 51 | 345 | RESTRICTED | review / ready |
| SUB-PROD-001 Retail Banking Products and Services Handbook.pdf | 52 | 246 | PUBLIC | review / ready |

**VERIFIED:** totals278 /1,598, no duplicate import, no reprocessing/publication/approval/audience change performed by this stage. PUBLIC is an audience choice, not approval. All six are still awaiting review. The active original files and private copies hash-match their original manifest.

**BLOCKED:** answers grounded in the actual six PDFs require independent approval/publication by a different authorized administrator from the uploader. The sole current admin uploaded them. Do not change the uploader or bypass review to manufacture a passing demonstration. Real-source answers and semantic citation accuracy remain NOT TESTED until this gate is satisfied. Real provider tests used synthetic disposable sources only.

## Database / backup preservation

**VERIFIED:** current schema3, 4 existing users, 6 document records, 6 versions, 1,598 chunks; read-only integrity and FK checks pass. Existing migration backup `backend/data/backups/pre-v3-20261213T194224592584.sqlite3` is present and valid at pre-migration schema2. Current users including their password hashes, document-version rows, chunk rows and every backup audit row exactly match the backup by primary key; audit count grew from39 to48. One document's `revision` differs from the older backup; its other fields and content match. This metadata drift is recorded in `history/DEADLINE_DOCUMENT_METADATA_COMPARISON.json`, not silently overwritten or described as byte-identical metadata.

No new schema migration was needed for this stage. Existing owner-scoped Notification, LoginAttempt and namespaced AppSetting storage were reused; no active accounts, original documents, simulated balances or banking terms were seeded/reset. The existing backup is private, ignored, outside the frontend, and the checked Windows ACLs lack broad user grants. Encryption, OneDrive retention/cloud-sync policy and disaster-recovery certification are NOT TESTED; Git ignore is not a substitute for OS access controls.

## Remaining limitations / priorities

- **PENDING before submission:** privately rehearse owner-admin, staff and customer sign-in using existing credentials; verify hardware speech in Chrome, desktop/mobile audio and microphone permissions. No passwords in chat or reports.
- **BLOCKED:** six-original answer demonstration until a separate authorized administrator reviews each source/audience and explicitly approves then publishes suitable material. None should be made public solely to fill an answer.
- **PENDING owner content:** approved bank history/contact details/product terms/fees. Empty honest states and educational examples remain; no fabricated information fills them.
- **PENDING after deadline:** richer server-trusted follow-up context, published-website-grounded chat scope, conversation resume into composer/message pagination, production-scale indexed global search and notification fan-out, notification retention controls, streaming/provider cancellation, exhaustive accessibility and speech locale/device testing.
- **NOT TESTED / outside local release:** production TLS/secure cookies, penetration/load/recovery tests, offline recognition availability, OCR/legacy DOC, external email delivery and public deployment. Recovery is admin-assisted; the app does not pretend email is sent. FTS5 retrieval is keyword-based, not a vector-embedding pipeline.

## Demonstration sequence

1. Browse Home/About/Products/Fees/Public Documents/Contact without login; show honest approved-content/empty states. Submit a synthetic contact enquiry and explain internal storage, no email delivery.
2. In `/chat`, select General banking education, allow Groq for the conversation and ask a general concept question. Show explicit separation from bank policy.
3. For voice, open Voice input settings/privacy, allow browser recognition, choose Speak question, stop, edit transcript and Send. Never speak credentials/KYC. Choose Listen to answer; demonstrate pause/resume/stop if a local English voice exists. If unavailable, demonstrate the clear fallback and keep typing.
4. Customer: profile, saved simulated account/transactions, calculators, learning quiz/save, notifications/history. No real deposits, transfers or lending.
5. Staff: show invitation-based signup with a synthetic owner-approved invitation, permitted documents and contact enquiries; show denied admin request.
6. Admin: review contact, edit a draft catalogue/About record, inspect revisions/audit and demonstrate explicit publication only with approved content. Do not publish the six originals for testing. Staff/admin RAG proof is in isolated real-provider evidence, distinct from the active library.
7. Explain remaining review gates and demonstrate unsupported source questions receiving an honest response.

## Startup

```powershell
# Terminal 1, project root:
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py

# Terminal 2, project root:
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

Frontend: http://127.0.0.1:5173 . Backend: http://127.0.0.1:8001 . `/api/health` reports SQLite connected. The correct existing Vite was retained, and only the verified BankWise backend process tree was reloaded after tests. Do not launch duplicates; stop your previous BankWise server in its own terminal before starting another.

Private Groq configuration remains only in ignored `backend/.env.sqlite.local` using `BANKWISE_GROQ_API_KEY`, `BANKWISE_GROQ_CHAT_ENABLED`, and optional `BANKWISE_GROQ_MODEL`. No environment file was modified in this final stage, and no key is included in this report. No package installation was needed.

## Files changed during this final stage

This list is relative to the preserved pre-stage source hashes, not the older Git commit (which already had substantial uncommitted prior work).

- `backend/app/main.py`
- `backend/app/ai/questions.py`
- `backend/app/api/administration.py`
- `backend/app/api/contact.py`
- `backend/app/api/content.py`
- `backend/app/api/discovery.py`
- `backend/app/api/documents.py`
- `backend/app/api/routes.py`
- `backend/app/api/workspace.py`
- `backend/app/services/education.py`
- `backend/app/services/notifications.py`
- `backend/app/services/publication.py`
- `frontend/src/App.jsx`
- `frontend/src/components/AssistantVoice.jsx`
- `frontend/src/components/LocalWorkspaces.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/Sidebar.jsx`
- `frontend/src/hooks/useSpokenAnswers.js`
- `frontend/src/pages/AiBankingChatPage.jsx`
- `frontend/src/pages/ChatHistoryPage.jsx`
- `frontend/src/pages/CustomerDashboard.jsx`
- `frontend/src/pages/DiscoveryPages.jsx`
- `frontend/src/pages/PublicPages.jsx`
- `frontend/src/services/api.js`
- `frontend/src/services/speech.js`
- `tests/frontend_api.test.mjs`
- `tests/speech.test.mjs`
- `tests/test_deadline_quality.py`
- `tools/browser_live_assistant.mjs`
- `tools/browser_smoke.mjs`
- `tools/verify_live_rag.py`
- `frontend/package.json`
Reports created: `BANKWISE_FINAL_DEADLINE_READINESS_REPORT.md`, `BANKWISE_PLATFORM_QUALITY_REPORT.md`, `BANKWISE_VOICE_AI_IMPLEMENTATION_REPORT.md`. Current README/remaining-issues checkpoints were updated. Test/evidence logs live in `history/`; active read-only verification JSON was refreshed. No commit or production deployment was performed.
