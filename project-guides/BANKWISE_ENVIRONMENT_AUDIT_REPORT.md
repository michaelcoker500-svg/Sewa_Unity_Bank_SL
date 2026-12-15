# BankWise environment audit and safe cleanup

## Current live configuration checkpoint: 13 December 2026

**VERIFIED:** native `backend/.env.sqlite.local` is now present, Git-ignored and loaded; its backend-only key works with real Groq. The misplaced key entry was cleared from `backend/sqlite.env.example`. Existing original backend/frontend credential files were preserved by the agent. Live website general education and real disposable-source RAG passed; see [live verification report](BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md). Earlier missing-key/disabled statements below are historical. The six original PDFs remain restricted and unpublished.


## Latest user-testing continuation: 13 December 2026

**COMPLETE / VERIFIED:** actual active SQLite contains one preserved owner administrator plus the newly created synthetic staff and customer. Staff/customer real API login, session restoration, role restrictions, private-draft exclusion, honest no-source RAG response and logout passed. Owner administrator password was not requested/reset. **PENDING:** choose usable staff/customer passwords privately using the account report; generated verification credentials were discarded.

**VERIFIED:** all six originals still exist exactly once in the active library: 278 pages and 1,598 indexed chunks; hashes, extracted content/page offsets, admin preview, citation metadata and draft boundaries passed again after account creation. **PENDING:** approved answers from the original six until independent review/publication; no document published. **BLOCKED / NOT TESTED:** live Groq (backend key absent, feature disabled).

**COMPLETE:** added FAQ category persistence and public/admin search/category controls. Verified with API regression tests and Chrome. Original homepage/design/navigation retained. No environment file changed during this continuation; four protected originals hash-match the audit baseline.

See [final implementation report](BANKWISE_FINAL_IMPLEMENTATION_REPORT.md) and [secure account/login sheet](BANKWISE_ACCOUNT_SETUP_REPORT.md) for current evidence and exact setup commands. Earlier counts and statements about there being no active staff/customer accounts below are historical and superseded by this checkpoint. Owner-admin actual browser login remains NOT TESTED; all-role Chrome sessions used disposable fixtures.


Date: 13 December 2026. Audit/cleanup status: **COMPLETE** for the current repository files and requested safe scope. Runtime validation: **VERIFIED**. Protected legacy files deliberately remain; this is not a claim that every historical occurrence of an old variable was deleted.

## Runtime findings

- `backend/app/core/config.py` uses `SettingsConfigDict(env_prefix='BANKWISE_', env_file=BACKEND / '.env.sqlite.local')`. This is the **only** declared backend dotenv file. It is currently absent, so defaults plus the process environment are used. No runtime file was created or changed by this audit.
- `backend/app/database/connection.py` uses the validated local SQLite path and Python SQLite driver through SQLAlchemy. No remote database URL or database password is required.
- `backend/tools/run_local.py` launches the existing FastAPI source, drops irrelevant inherited legacy database/cloud settings, and does not read old `.env` or staging files.
- `frontend/vite.config.js` uses `envDir: false`; `frontend/src/services/api.js` uses relative `/api` requests with cookies. There is no required frontend dotenv variable or browser API key. `BANKWISE_BACKEND_PORT` optionally changes the Vite process proxy target, not the backend listener.
- Tests use process overrides pointing at disposable SQLite/files. `tests/test_local_configuration.py` verifies the native file/prefix and deliberately supplies invalid legacy URL fixtures to prove they cannot select the database. It does not load real credentials.
- README/setup guidance refers to the current native backend templates. Historical reports and source archives may retain old filenames as evidence. There is no active deployment configuration loading the removed staging examples.

## Every existing environment file

Ten project environment/example files existed at the start. Dependency folders, `.git`, private runtime data and recovery archives were excluded from the project-config inventory. Values were inspected only locally as needed and are not printed or copied here.

| File | Purpose | Currently loaded? | Still required? | Action / reason |
|---|---|---|---|---|
| `.env.example` | Root reference guide; points to the backend SQLite template. Not a runtime dotenv file. | No | No runtime requirement; optional setup guide | UPDATED: Confirmed placeholder-only template replaced with current SQLite/native-session/backend-provider guidance; no credentials inserted. |
| `backend/.env` | Original legacy backend configuration containing credentials; protected and unused. | No | No; retained to protect original credentials | RETAINED: Protected original credential-bearing local file; not loaded by the current application. |
| `backend/.env.example` | Current native FastAPI/SQLite setup template. Optional to copy into .env.sqlite.local. | No | No runtime requirement; optional setup guide | UPDATED: Confirmed placeholder-only template replaced with current SQLite/native-session/backend-provider guidance; no credentials inserted. |
| `backend/.env.staging.local` | Original legacy staging configuration containing credentials; protected and unused. | No | No; retained to protect original credentials | RETAINED: Protected original credential-bearing local file; not loaded by the current application. |
| `backend/sqlite.env.example` | Retained compatible alias of the current native backend template used by existing setup instructions. | No | No runtime requirement; optional setup guide | UPDATED: Confirmed placeholder-only template replaced with current SQLite/native-session/backend-provider guidance; no credentials inserted. |
| `backend/staging.env.example` | Former cloud/PostgreSQL staging template; confirmed credential-free and unreferenced by active source/tests/launchers. | No | No | REMOVED FROM ACTIVE TREE: Credential-free obsolete staging template; zero active code/test/launcher references, archived before removal. |
| `frontend/.env` | Original legacy frontend configuration; contains old public client configuration, not active backend provider credentials. | No | No; retained to protect original credentials | RETAINED: Protected original credential-bearing local file; not loaded by the current application. |
| `frontend/.env.example` | Former placeholder-only frontend template, now explains same-origin API proxy and that no frontend variables are required. | No | No runtime requirement; optional setup guide | UPDATED: Confirmed placeholder-only template replaced with current SQLite/native-session/backend-provider guidance; no credentials inserted. |
| `frontend/.env.staging.local` | Original legacy frontend staging client configuration; protected and unused. | No | No; retained to protect original credentials | RETAINED: Protected original credential-bearing local file; not loaded by the current application. |
| `frontend/staging.env.example` | Former placeholder-only frontend cloud staging template; no active source/test/launcher references. | No | No | REMOVED FROM ACTIVE TREE: Credential-free obsolete staging template; zero active code/test/launcher references, archived before removal. |

The frontend example initially triggered a conservative credential heuristic. A proper dotenv parse established that its old key was a recognizable placeholder, so updating that example did not overwrite a real credential. The actual frontend `.env` and `.env.staging.local` client-key values were classified by known public-publishable prefixes without displaying them. Their files remain untouched. No backend-secret variable names or recognized privileged provider/service-key material were found in those frontend files or the built browser assets inspected.

Both retired staging examples were saved in `history/PRE_FINAL_INTEGRATION_SOURCE.zip` before removal. Credential-bearing files were not copied into this source archive. No current application source, test or launcher references either retired example.

## Explicitly checked paths that do not exist

- `.env` - absent; no file was invented or created.
- `.env.local` - absent; no file was invented or created.
- `.env.staging` - absent; no file was invented or created.
- `.env.production` - absent; no file was invented or created.
- `backend/.env.sqlite.local` - absent; no file was invented or created.
- `backend/.env.local` - absent; no file was invented or created.
- `backend/.env.production` - absent; no file was invented or created.
- `frontend/.env.local` - absent; no file was invented or created.
- `frontend/.env.production` - absent; no file was invented or created.

`backend/.env.sqlite.local` is intentionally included in that list: it is a supported optional path, not an existing required secret file. The application starts without it.

## Native variable contract

All settings have safe local defaults; **no environment variable is mandatory for ordinary local startup**.

| Name | Purpose |
|---|---|
| `BANKWISE_APP_NAME` | Application title. |
| `BANKWISE_DATABASE_PATH` | Optional private local SQLite file path; existing default data must not be silently switched to a new file. |
| `BANKWISE_DOCUMENTS_PATH` | Optional private local original-file directory. |
| `BANKWISE_FRONTEND_ORIGIN` | Permitted browser origin, default local Vite origin. |
| `BANKWISE_SESSION_HOURS` | Bounded 1-24 hour native session lifetime. |
| `BANKWISE_COOKIE_SECURE` | Secure-cookie flag; false for local HTTP, true only with an appropriate HTTPS deployment. |
| `BANKWISE_GROQ_CHAT_ENABLED` | Explicit provider enablement; currently false. |
| `BANKWISE_GROQ_API_KEY` | Backend-only secret required only when external Groq synthesis is enabled. Currently not configured in active settings. |
| `BANKWISE_GROQ_MODEL` | Existing provider model setting; a real provider request/model availability is not verified by this audit. |
| `BANKWISE_BACKEND_PORT` | Optional Vite-process proxy port override; not a FastAPI settings field and not required by default. |

There is no application `SESSION_SECRET` or JWT key requirement in this implementation: native opaque sessions are random and stored hashed on the server. No unused secret variable was invented.

To configure Groq later, use **only `backend/.env.sqlite.local`**, based on `backend/.env.example` or the compatible `backend/sqlite.env.example`. Configure `BANKWISE_GROQ_API_KEY` privately and enable `BANKWISE_GROQ_CHAT_ENABLED` deliberately. Do not copy the key to React, do not paste it into chat and do not commit the local file. Empty template key fields are intentionally empty, not fake credentials. Original legacy `GROQ_API_KEY`/`GROQ_MODEL` names are not silently copied or used as fallback configuration.

## Obsolete names found (names only)

The following obsolete database/cloud/browser settings were present in the old originals/templates; retained protected originals still contain some of them, but current runtime does not use them:

- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`.
- `DATABASE_URL`.
- `SUPABASE_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
- `SUPABASE_AUTH_ISSUER`, `SUPABASE_AUTH_AUDIENCE`.
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`.

Legacy unprefixed application/provider names also found: `APP_NAME`, `ENVIRONMENT`, `FRONTEND_ORIGIN`, `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_CHAT_ENABLED`. Current FastAPI configuration uses the documented `BANKWISE_` names instead. No old hostnames, project URLs, database usernames, passwords, tokens or keys are reproduced.

## Secret preservation and Git

- **VERIFIED:** byte fingerprints of `backend/.env`, `backend/.env.staging.local`, `frontend/.env` and `frontend/.env.staging.local` remain unchanged.
- **VERIFIED:** `git check-ignore` covers those originals, the optional native local config, root `.env`/local/production files, private SQLite/data and recovery files.
- **VERIFIED:** `git ls-files` found no protected local runtime environment file in the current index. Safe credential-free example templates remain intentionally trackable.
- **VERIFIED:** no recognized private provider/service-key prefixes or PEM private keys were found in the built frontend assets inspected. This is a scoped check, not a complete historical-secret certification.
- `.gitignore` already provided the necessary protection, so it was not changed merely to duplicate working rules. Git history was not rewritten. Original credential values were neither displayed nor moved into reports/archives.

## Validation after cleanup

- Current backend templates were parsed through the actual `Settings` class successfully.
- **VERIFIED:** documented backend command `backend/.venv/Scripts/python.exe backend/tools/run_local.py` was started; `http://127.0.0.1:8001/api/health` returned 200 with SQLite connected.
- **VERIFIED:** documented `npm --prefix frontend run dev` was started; `http://127.0.0.1:5173/` returned the BankWise page and `/api/health` through Vite reported the same SQLite backend.
- **VERIFIED:** the running active frontend proxy's public document list is empty, as expected for six RESTRICTED drafts.
- **VERIFIED:** 63 backend tests passed after import/cleanup; 9 frontend tests passed; production build passed; lint has zero errors and zero warnings; Chrome workflow passed, including saving a transaction through the refactored customer form and reloading its persisted balance.
- These servers use the active configuration and remain available locally. The Chrome suite separately uses disposable fixtures and isolated ports. No active credentials were used for synthetic role/session tests.

Environment cleanup did not mutate database/authentication/document contents. The six-source import was performed separately under the explicit application-integration request, through the supported importer after a private SQLite backup. The existing administrator was not recreated or reset. No original PDF was modified, no document was published, and no external database or live provider request was performed.
