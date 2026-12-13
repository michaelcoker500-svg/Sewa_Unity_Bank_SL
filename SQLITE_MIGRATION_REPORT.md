# BankWise SQLite migration report

Date: 2026-12-13. Scope: local educational application. Source changes are implemented, not a proposal.

## Result and architecture

**COMPLETE for the local SQLite migration.** React calls a same-origin `/api` proxy; FastAPI owns
sessions, authorization, calculations, persistence, document permissions and private files. SQLAlchemy
uses Python's SQLite driver. No Supabase SDK, cloud role RPC, PostgreSQL login or Storage client remains
in the active runtime. Neither Supabase project was contacted or changed. No remote SQL/migration was
executed. SQLite schema creation and test mutations did run locally in disposable files.

Existing secret `.env` and staging configuration files were neither edited nor loaded by the new
runtime. The new optional template is `backend/sqlite.env.example`, and the only backend dotenv file
read is `backend/.env.sqlite.local`. Frontend dotenv loading is disabled and API requests always use
same-origin paths, so stale cloud API URLs cannot redirect requests. The Vite proxy targets loopback
8001 by default; `BANKWISE_BACKEND_PORT` is an optional numeric loopback port override for local tests.

## Implemented functionality and evidence

| Area | Status | Evidence and limits |
|---|---|---|
| Native registration/login/logout | COMPLETE locally | FastAPI tests and Chrome registration/session restoration. Customer role is assigned by the server, with a zero-balance account in the same transaction. |
| Password/session protection | COMPLETE locally | Salted scrypt hashes; random opaque session cookies; only SHA-256 token hashes stored; HttpOnly/SameSite=Lax; expiry, refresh, revocation and password-change tests. No browser token storage. |
| Role checks | COMPLETE locally | Single required role column, database CHECK, backend customer/staff/admin dependencies; 401/403 and forbidden escalation tests. No client-supplied identity is used. |
| Administrator provisioning | COMPLETE locally | First-admin CLI with hidden password prompt, duplicate bootstrap rejection and operator reset tests; subsequent user creation through administrator API/UI. No default users/passwords. |
| Last-administrator protection | COMPLETE for application operations | BEGIN IMMEDIATE serialization, expected-role checks, audit in the same transaction, session revocation and rollback/concurrency tests. Local filesystem owners can still modify the database directly; no claim of protection from the OS administrator. |
| Profile/account/transaction data | COMPLETE locally | Owner-filtered endpoints; signed integer-cent simulated ledger; concurrent withdrawals cannot overdraw; customer browser shows persisted balance. |
| Loan/savings/SME illustrations | COMPLETE locally | Existing backend calculation math preserved; public calculation endpoints; authoritative recomputation when saved; saved estimates displayed on dashboard. SME illustration is not underwriting. |
| Products/fees | COMPLETE locally | SQLite catalogs; administrator create/edit/publish API/UI; public catalog reads; initial entries explicitly educational. No silent fallback data. |
| Support/notifications | COMPLETE locally | Scoped enquiry/reply/status/read endpoints, reply notification creation and ownership tests; connected UI pages. Staff can handle unassigned/self-assigned support cases, not arbitrary customer conversations. |
| Conversation history | COMPLETE locally | Owner-only stored conversations/messages with ordered positions, deletion and source revocation checks; connected history UI. |
| TXT document processing | COMPLETE locally | Private files, version records, extraction/chunks, separate reviewer, publication/retirement and authorized downloads. Real Chrome upload/approve/publish and API citation tests. |
| PDF processing | PARTIAL | Signature/size validation and private upload implemented; optional pypdf is not installed here. Parser-unavailable versions cannot be published. PDF extraction/OCR not verified. Re-upload as a new version after installing the optional parser; there is no background reprocessing worker. |
| Grounded answers | COMPLETE for lexical extract retrieval | Only permitted published chunks reach answer/citations; document/version/chunk/page/character offsets; retirement redacts saved answers on read. This is exact source extraction, not semantic/vector retrieval or LLM synthesis. |
| Groq | PARTIAL / live provider unverified | Existing adapter preserved, backend-only configuration, consent, history limits, timeout and sanitized error mapping; mocked adapter and endpoint failure tests. No live provider call was made. |
| KYC | NOT STARTED / deliberately denied | KYC ingestion is rejected and KYC access is denied; no claim of a compliant KYC system. |
| Email confirmation/self-service email recovery | NOT STARTED | No SMTP/email provider configured. Recovery UI truthfully directs to the trusted local operator reset command. |
| Production/multi-host deployment | NOT VERIFIED | This is a loopback local application. HTTPS/cookie-secure configuration, scalable rate limiting, penetration testing, encryption/backup/restore operations and production hosting require separate work. |

## Database design and operations

`backend/app/models/banking.py` defines schema versioning, users, login sessions/attempts, simulated
accounts/ledger entries, products, fees, saved simulations, support/replies, notifications, documents,
versions/chunks, conversations/messages, audit events and application metadata. `initialize.py` creates
the schema only for a new empty database; it refuses an unrecognized file/schema version. It does not
migrate cloud data or overwrite an old database. There is no PostgreSQL role, pooler, RLS or service-role
credential in this architecture. Application ownership/role checks now enforce data access.

SQLite uses foreign keys, WAL, a bounded lock timeout, ordinary SQLAlchemy session rollback, and
`BEGIN IMMEDIATE` for security-sensitive mutations. Requests recheck role/session state after obtaining
the write lock. The role is one field rather than a many-to-many assignment table. Role replacement
cannot temporarily create two assignments. Provisioning a customer role also ensures a simulated account.

Document binaries have opaque generated storage names outside the frontend. Downloads are authenticated,
permission checked and non-cacheable; files are not statically mounted. Publication is serialized and
retires the previous publication. KYC files never enter retrieval. Search is limited to 5,000 published
chunks/three matches; large-corpus search, antivirus/sandboxed PDF processing and a durable ingestion queue
are outside this local implementation. Citation enforcement is in backend code/transactions; no RLS is
being claimed for SQLite.

## Test evidence

- `backend/.venv/Scripts/python.exe tools/run_tests.py`: **44 tests passed**. This includes actual
  disposable SQLite/FastAPI tests, local configuration tests, calculator/chunking unit tests and mocked
  Groq tests. Outbound DNS/TCP is blocked by this runner; local loopback is allowed for test infrastructure.
- `npm --prefix frontend test`: **9 tests passed** using mocked fetch to check request contracts,
  credentials, CSRF header, errors, uploads/downloads and conversation IDs.
- `npm --prefix frontend run build`: **passed**, Vite 7.3.8; final build produced a ~405 kB JS bundle
  (~114 kB gzip). Build success alone is not integration verification.
- `npm --prefix frontend run lint`: **exit 0, seven warnings**. Five concern state resets/fetches in effects;
  two concern mixed component/hook exports and fast refresh. No lint errors. These are not described as a
  warning-free lint result.
- `node tools/browser_smoke.mjs`: real headless Chrome + Vite proxy + FastAPI + temporary SQLite.
  Customer registration uses the React form; portal pages restore the cookie session. Simulated balance
  persists, staff/admin sign-in works, staff TXT upload uses the React form, a different administrator
  approves/publishes through React controls, and the customer receives an authorized cited answer.
  No unhandled browser exceptions were observed. The test uses synthetic accounts and ports 48001/5481;
  it closes only its own child processes and removes its temporary database/files.

Earlier intermediate checks found an inconsistent support reply success status (fixed to 201), a test
fixture using the wrong Groq exception constructor (fixed), and browser timing/heading checks (fixed).
Final results above supersede those intermediate failures. The installed Starlette TestClient emits an
httpx deprecation notice; tests still pass. Frontend VM-module tests emit Node's experimental API notice.
No real customer accounts, Supabase data, passwords, tokens or keys were copied into tests.

## Cleanup and preservation

Before changes, `history/PRE_SQLITE_SOURCE.zip` captured **151** existing source files and a hash/size
manifest, including uncommitted source work. Original environment files, dependencies, runtime data and
prior archives were excluded. All snapshot entries were rechecked by SHA-256; all **85** retired files
were byte-verified against the archive before removing them from the active tree. The archive and
`history/RETIRED_FILES.json` remain locally. Old delivery archives were moved into
`history/legacy_artifacts/`. See `SQLITE_CLEANUP_MANIFEST.md` for every retired path/hash.

Retired material includes old Supabase role/JWT/staging tools and tests, PostgreSQL SQL packages,
obsolete cloud reports/bundle generators, hardcoded fake user/transaction data, unused starter assets
and the PostgreSQL Docker Compose definition. Old environment files/templates remain untouched for
recovery but are unused. Supabase SDK/CLI dependencies were removed from package manifests/lockfiles;
offline npm prune removed unused installed packages. No packages were newly installed. Retained tests
for calculator math, chunking and the Groq adapter were preserved.

The inventory below is compared against the pre-migration snapshot, not Git HEAD, so it does not confuse
prior uncommitted work with work performed during this migration. Git history was not rewritten and no
commit was created. New migration documents/results are additional to this implementation inventory.

## New implementation/configuration/test files

- `backend/app/api/administration.py`
- `backend/app/api/auth.py`
- `backend/app/api/documents.py`
- `backend/app/api/workspace.py`
- `backend/app/database/initialize.py`
- `backend/app/documents/local_storage.py`
- `backend/app/models/banking.py`
- `backend/app/services/local.py`
- `backend/requirements-documents.txt`
- `backend/sqlite.env.example`
- `backend/tools/manage.py`
- `backend/tools/run_local.py`
- `frontend/src/components/LocalWorkspaces.jsx`
- `frontend/src/components/SavedCalculation.jsx`
- `frontend/src/services/prompts.js`
- `tests/test_local_configuration.py`
- `tests/test_sqlite_application.py`
- `tools/browser_smoke.mjs`
- `tools/run_tests.py`

## Modified implementation/configuration/test files

- `.gitignore`
- `README.md`
- `backend/app/api/routes.py`
- `backend/app/core/config.py`
- `backend/app/core/security.py`
- `backend/app/database/connection.py`
- `backend/app/main.py`
- `backend/requirements.txt`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/components/Footer.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/Sidebar.jsx`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/pages/AdminAnalyticsPage.jsx`
- `frontend/src/pages/AdminApprovalsPage.jsx`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/AdminProductsFeesPage.jsx`
- `frontend/src/pages/AdminSecurityAuditPage.jsx`
- `frontend/src/pages/AdminSettingsPage.jsx`
- `frontend/src/pages/AdminUsersPage.jsx`
- `frontend/src/pages/AiBankingChatPage.jsx`
- `frontend/src/pages/AuthPage.jsx`
- `frontend/src/pages/BankingFeesPage.jsx`
- `frontend/src/pages/BankingProductsPage.jsx`
- `frontend/src/pages/ChatHistoryPage.jsx`
- `frontend/src/pages/CustomerDashboard.jsx`
- `frontend/src/pages/CustomerProfilePage.jsx`
- `frontend/src/pages/LandingPage.jsx`
- `frontend/src/pages/PasswordRecoveryPage.jsx`
- `frontend/src/pages/PersonalLoanCalculatorPage.jsx`
- `frontend/src/pages/SavingsCalculatorPage.jsx`
- `frontend/src/pages/SmeLoanCalculatorPage.jsx`
- `frontend/src/pages/StaffDashboard.jsx`
- `frontend/src/pages/StaffDocumentsPage.jsx`
- `frontend/src/pages/StaffUnansweredPage.jsx`
- `frontend/src/pages/SupportPage.jsx`
- `frontend/src/services/api.js`
- `frontend/vite.config.js`
- `package-lock.json`
- `package.json`
- `tests/frontend_api.test.mjs`

## Final housekeeping checks

- Active runtime scan: 58 Python/JavaScript/JSX files; no Supabase, Psycopg or PostgreSQL references.
- Root/frontend manifests and lockfiles contain no Supabase dependency.
- Git ignore checks passed for the SQLite database, private documents, local secret configuration and recovery archive.
- `SQLITE_TEST_RESULTS.json` records the verified command results and mocked/live distinctions.

## Start and remaining actions

1. Follow `README.md` and launch backend/frontend in two terminals. No environment setup or database
   provisioning is required for default local use; the empty SQLite database initializes on startup.
2. Register a new local customer. Old Supabase accounts have not been migrated.
3. Bootstrap your first administrator with `backend/tools/manage.py create-admin`; no credentials should
   be pasted in chat or supplied as command arguments. Create staff through the administrator portal.
4. Use `BANKWISE_DATABASE_PATH` and `BANKWISE_DOCUMENTS_PATH` in the optional local backend configuration
   to place persistent data outside OneDrive. Never serve these directories publicly. Back up the database
   and private files together while your backend is stopped.
5. For PDF search, install the optional document requirements yourself and re-upload as a new version.
   For live Groq, configure the backend-only provider key locally and perform a separately recorded live test.

The ordinary local application was not left running. No remote project, Auth user, Storage object,
permission, policy, migration or deployment was modified. This report does not certify production banking
security or claim real financial services; all banking remains simulated.
