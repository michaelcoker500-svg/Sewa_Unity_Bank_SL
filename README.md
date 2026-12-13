# BankWise - local educational banking

React/Vite/Tailwind -> same-origin `/api` proxy -> FastAPI -> SQLite and private local files.
Supabase Auth, PostgreSQL, the Data API, Storage and cloud role RPCs are no longer used.
All accounts and financial activity are educational simulations, with no real transfers or lending.

## Start on Windows (PowerShell)

From the project root, use two terminals:

```powershell
# Terminal 1: backend, http://127.0.0.1:8001
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
# Terminal 2: frontend, http://127.0.0.1:5173
npm --prefix frontend run dev
```

Open **http://127.0.0.1:5173**. Use this hostname consistently. The Vite proxy forwards API
calls and cookies to FastAPI; no frontend API keys or environment file are needed.
If either port is occupied, close your own old launcher before retrying. No existing process
was stopped by this migration. The browser test stops only its own disposable child processes.

Existing installed dependencies were reused. For a fresh checkout only:

```powershell
py -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

PDF extraction uses pypdf (now included in the backend requirements). PDF, DOCX and UTF-8 TXT
are supported. DOCX extraction uses the bounded local ZIP/XML parser in
`backend/app/documents/processing.py`; it preserves headings and paragraph references without
inventing page numbers. Legacy DOC files require local conversion to DOCX. Scanned PDFs require
OCR, which is not implemented. Vector embeddings are not used.

## Accounts

Register in the browser to create a customer, a zero-balance simulated account and a notification
in one transaction. The role cannot be selected during public registration.

Bootstrap the **first administrator** from a separate root terminal:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/manage.py create-admin
```

Enter an email, display name and a new password when prompted. Passwords are hidden and must be
10-128 characters. No default accounts or passwords are shipped. Once an administrator exists,
use **Admin -> Users and roles** to create staff/administrators or replace a user's role.
Role changes revoke the user's sessions, check the expected current role, serialize writers and
prevent removal/deactivation of the last active administrator. There is no user deletion API.
The local OS operator and anyone who can edit the database file remain trusted.

Signed-in users change passwords under **My profile -> Change password**. Forgotten passwords
require an administrator to verify identity outside the application, then run:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/manage.py reset-password
```

This revokes existing sessions. Email delivery, email confirmation and self-service email recovery
are not configured. Existing Supabase users/passwords/data were not imported.

## Data and configuration

Defaults: `backend/data/bankwise.sqlite3` and `backend/data/documents/`. Both are Git-ignored.
The schema initializes automatically only for a new/empty SQLite database. An unrecognized database
or unsupported schema version is refused. Version 1 upgrades to version 2 transactionally, after a
private SQLite backup in the database directory backups folder. Use one backend process for this local app.

Optional overrides go **only** in `backend/.env.sqlite.local`, using `backend/sqlite.env.example`.
Original credential-bearing backend/frontend `.env` and `.env.staging.local` files remain untouched
and unused. Credential-free examples now document SQLite; unused staging templates were archived
and removed. See `BANKWISE_ENVIRONMENT_AUDIT_REPORT.md`. Vite uses
`envDir: false`, so it does not load the old frontend cloud environment files. No Supabase secret
is required. Keep optional Groq credentials in backend configuration only.

The repository is inside OneDrive. For ongoing use, set `BANKWISE_DATABASE_PATH` and
`BANKWISE_DOCUMENTS_PATH` to private local folders outside synchronization, with access limited
to your OS account. SQLite files and documents are not encrypted by this application. Do not
place them in `frontend/public`, share them, or use the same file from multiple computers.
To back up, stop your own backend and copy the database plus document directory together. Never
copy just the main SQLite file while a writer is running: WAL data may not have been checkpointed.

## Documents and assistant

The public homepage, About, products, fees, FAQs, public documents, Contact, Privacy Policy, Terms
and assistant are accessible without login. Administrators manage published website information
under **Public information**, and question/feedback review under **AI questions and feedback**.
Bank-specific contact details and policies are not fabricated when approved content is absent.

Staff upload a private PDF/DOCX/TXT version, classify it and submit it for review. New uploads default
to **RESTRICTED**. An administrator **other than the uploader** approves and publishes a ready version.
The five scopes are PUBLIC, CUSTOMER (shared signed-in educational information), STAFF, ADMIN and
RESTRICTED (administrator plus explicit individual readers). Personal documents must use restricted
grants, not the shared CUSTOMER scope. KYC-record processing remains disabled.

Changing a scope withdraws approval/publication. Reprocessing replaces chunks/index rows atomically
and requires a fresh review. Publishing a replacement retires the previous version. Archive, retrieval
disabling and confirmed library removal prevent retrieval; removal retains the original privately for
audit retention. Files are never mounted as static assets. PUBLIC downloads are separately filtered;
other downloads require a session and backend permission checks.

The assistant uses SQLite FTS5/BM25 to retrieve approved permitted extracts and real document,
version, chunk, section and page references. Word sources use paragraphs where physical pages are
unknown. Retired/reprocessed/revoked sources redact affected answers when history is read again.
No matching evidence produces an explicit unanswered result, recorded for administrator review.

The assistant has two explicit answer types. **Approved documents** retrieves authorized published
sources with title/page citations; missing evidence remains an honest unavailable-source result.
**General banking education (Groq)** explains concepts without searching the document library and
is labelled as general education, with no document citations or official bank-policy claims.

Groq requires `BANKWISE_GROQ_CHAT_ENABLED=true`, backend-only `BANKWISE_GROQ_API_KEY` in
`backend/.env.sqlite.local`, and explicit user consent. General mode sends only the current question;
document synthesis sends only that question and matching approved PUBLIC extracts. Internal sources
and previous messages stay local. Provider failures are explicit errors, never fake answers.

Live Groq has now been verified with a real completion, a disposable approved-public-source RAG
request and the actual website general-education form. See `BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md`.
To use it, open http://127.0.0.1:5173/chat, choose **General banking education (Groq)**, tick consent
and ask a concept question. The original six PDFs remain restricted/unpublished. Never put a real
key in an example/frontend file. Use `backend/tools/configure_groq.py` privately for later key updates.

### The six actual initial training sources

All six supplied PDFs are in `docs/`. Their actual titles, SHA-256 hashes and verification results are
in `BANKWISE_RAG_DOCUMENT_STATUS.md` and `BANKWISE_RAG_SOURCE_MANIFEST.json`. The six originals are now registered in the active SQLite library as **RESTRICTED / review**:
278 pages and 1,598 indexed chunks. Original hashes and private copies were verified. Nothing was
published. Current active-database evidence is in `BANKWISE_ACTIVE_RAG_VERIFICATION.json`.

Verify the active library without changing its records:

```powershell
.\backend\.venv\Scripts\python.exe tools/verify_active_library.py
```

For a fresh installation, import only after creating an administrator. The current installation
already has its administrator and six sources; do not recreate the administrator or reset its password.

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/import_training.py .\docs
```

The trusted local operator enters an existing active administrator email. Imports remain RESTRICTED
and in review. A separate authorized reviewer must examine each source, decide its allowed readers
and explicitly approve/publish it. Do not publish internal training material to PUBLIC simply to make
the public assistant answer. Nothing in the importer performs publication.

## Tests

```powershell
.\backend\.venv\Scripts\python.exe tools/run_tests.py
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
node tools/browser_smoke.mjs
.\backend\.venv\Scripts\python.exe tools/verify_training_sources.py
```

Backend tests use disposable SQLite databases and deny outbound network connections. Groq adapter
tests mock the provider. The browser smoke test needs the installed Chrome path configured in the
script and a built frontend. It uses isolated ports 48001/5481, synthetic accounts and temporary files;
it never uses the ordinary database. These checks do not verify production hosting or a real provider.

## Recovery and retired files

`history/PRE_SQLITE_SOURCE.zip` preserves 151 pre-change source files, including existing uncommitted
work. Environment files, private runtime data, dependencies and previous archives were excluded.
`history/RETIRED_FILES.json` identifies 85 obsolete files removed from the active tree after verifying
their bytes and hashes against this archive. Old environment files remain in place for your own
recovery and are not loaded. See `SQLITE_MIGRATION_REPORT.md` and `SQLITE_CLEANUP_MANIFEST.md`.

Current verification: see `BANKWISE_CONTINUATION_VERIFICATION.md`, `BANKWISE_POST_MIGRATION_VERIFICATION.md` and `BANKWISE_REMAINING_ISSUES.md`. Earlier SQLite reports are historical checkpoints.
