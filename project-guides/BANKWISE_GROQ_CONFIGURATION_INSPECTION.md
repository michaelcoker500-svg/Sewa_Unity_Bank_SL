# BankWise Groq configuration inspection

## Working live Groq checkpoint: 13 December 2026

**COMPLETE / VERIFIED:** the private backend configuration now loads and real Groq completion, approved disposable-source RAG and actual website general-education answer display have succeeded. Select General banking education (Groq), consent and ask a concept question at http://127.0.0.1:5173/chat . See [live verification report](BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md).

The earlier key was rejected, then the owner privately replaced it with a working key. Current tests: 77 backend, 12 frontend, lint zero, build and Chrome regression passed. The key entry was removed from the example. Existing BankWise backend was verified and reloaded; frontend retained. **BLOCKED separately:** approved answers from the six actual PDFs, which remain RESTRICTED/review/unpublished. No publication, role or password changes occurred. Earlier missing-key statements below are historical.


Date: 13 December 2026. Inspection only. The latest instruction to inspect configuration supersedes the earlier implementation/provider-test request. Only this requested findings report was created; no application, configuration, environment, account or database file was changed. No server was started/stopped/restarted and no Groq request was made.

## Finding

The expected private configuration file is:

`C:\Users\micha\OneDrive\Desktop\Sub_applicatio_BankWise\backend\.env.sqlite.local`

**It does not currently exist.** A nonempty credential-like `BANKWISE_GROQ_API_KEY` value is instead present in `backend/sqlite.env.example`. That template is **not loaded** by the application. Merely editing it does not configure the backend.

Secret-handling incident: the assistant mistakenly read that example file directly during inspection, exposing the credential-like value in tool output. Its validity was not tested. Revoke/rotate the affected key privately. It is not reproduced in this report. The file was not modified or copied. Do not commit/share the credential-bearing example; restore its key entry to empty privately after rotation. The file is currently untracked in the Git index; that does not prove it has never been shared elsewhere.

## Configuration mechanism and actual loading

`backend/app/core/config.py`, `Settings`:

- Uses **Pydantic Settings** (`BaseSettings`, `SettingsConfigDict`).
- Declares `env_prefix='BANKWISE_'`.
- Declares a single dotenv source: the absolute backend path `.env.sqlite.local`.
- Instantiates `settings = Settings()` at module import/startup.
- Stores the provider credential as `SecretStr`, field `groq_api_key`.
- Uses python-dotenv through Pydantic's dotenv source; no separate application `load_dotenv()` call was found in the inspected active source.
- Process environment variables take precedence over the dotenv source. Defaults apply if neither supplies a setting.

`backend/tools/run_local.py` launches `uvicorn app.main:app` from the backend directory on `127.0.0.1:8001`. It does not pass `--env-file`, load templates or copy configuration files. Importing the application loads the Pydantic settings above. It retains inherited `BANKWISE_*` variables while excluding irrelevant legacy cloud/database settings.

| Inspected file | Runtime loading | Sanitized finding |
|---|---|---|
| `backend/.env.sqlite.local` | Expected native dotenv file | Missing |
| `backend/.env` | Not loaded by native settings/launcher | Protected legacy file retained |
| `backend/.env.staging.local` | Not loaded by native settings/launcher | Protected legacy file retained |
| `backend/.env.example` | Template only; not loaded | Native key entry empty |
| `backend/sqlite.env.example` | Template only; not loaded | Contains a nonempty credential-like native key; needs private rotation/cleanup |
| Root/frontend environment files | Not a backend configuration source | Cannot configure the Groq backend through these files |

## Exact provider variables

| Variable | Purpose |
|---|---|
| `BANKWISE_GROQ_API_KEY` | Backend-only provider credential |
| `BANKWISE_GROQ_CHAT_ENABLED` | Feature switch; currently defaults to false |
| `BANKWISE_GROQ_MODEL` | Model selection; source default is `openai/gpt-oss-20b` |

`backend/app/api/routes.py`, `ask_assistant()`, passes the configured secret to `backend/app/ai/groq_service.py`, `generate_answer(api_key=...)`. Unprefixed `GROQ_API_KEY` is not the native setting and is not automatically used as a fallback.

## Availability evidence and limits

- Fresh `Settings()` in the project's existing virtual environment: **loads successfully; key absent; Groq disabled**.
- Current inspection process environment: **`BANKWISE_GROQ_API_KEY` absent**. This is not an inspection of another process's memory.
- Existing running backend, read-only GET `/api/chat/status`: **HTTP 200; `external_synthesis_configured=false`**.
- That public flag combines feature enablement and nonempty key presence. It **cannot independently prove whether the already-running server has a key but is disabled**. Its process environment was not read. Therefore exact key presence inside that existing server is **NOT INDEPENDENTLY VERIFIED**.
- Installed distribution versions in `backend/.venv`: `pydantic-settings 2.16.4`, `python-dotenv 1.2.4`, `groq 1.7.0`. No package installation occurred.
- `git check-ignore` confirms `backend/.env.sqlite.local` is ignored. Do not force-add it to Git.
- No provider initialization, model availability request, real completion, browser workflow or test suite was run in this inspection. A package being installed is not proof of working credentials or live model access.

## Safe owner configuration steps

1. Revoke/rotate the exposed credential privately in the provider dashboard. Do not send any key in chat.
2. In your local editor, create the exact private file `backend/.env.sqlite.local` yourself. Save as **All files** if using Notepad so the filename does not gain a `.txt` suffix. If it already exists when you do this, edit only the relevant entries and preserve other settings.
3. Put these entries in that private backend file, replacing the placeholder privately with the replacement credential:

```dotenv
BANKWISE_GROQ_API_KEY=<enter your replacement key privately>
BANKWISE_GROQ_CHAT_ENABLED=true
BANKWISE_GROQ_MODEL=openai/gpt-oss-20b
```

The placeholder above is not a working credential. Do not add database/document path overrides or copy unrelated old configuration just to enable Groq.

4. Privately clear the credential from `backend/sqlite.env.example`; templates should contain an empty key entry. No cleanup was performed during this inspection because configuration modifications were prohibited.
5. Do not put the key in React files, frontend environment files, source control, screenshots or logs. The new native private file is already Git-ignored.
6. When you authorize resuming integration work, restart the existing backend once so module-level settings are reloaded. Do not launch a duplicate instance on port 8001. The documented command, from the project root, is:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

No restart was performed by this inspection. Existing process-level `BANKWISE_*` overrides, if set in the terminal used to launch the backend, take precedence over the private file and should be reviewed privately if configuration still appears unexpected.

## Separate document-publication blocker

A working key alone does not permit use of unpublished PDFs. The assistant calls Groq only with eligible approved PUBLIC evidence and explicit user consent. Internal sources remain local. This inspection did not access or change document publication, permissions or the database. The prior six-source review blocker is separate from this configuration mismatch.

## Files and commands inspected

Read the attached request, `backend/app/core/config.py`, `backend/tools/run_local.py`, `backend/app/ai/groq_service.py`, `backend/requirements.txt`, template files, relevant route references, `frontend/vite.config.js` and README startup references. Searched active backend/tools for dotenv/env-file/Groq settings references. After the handling error, dotenv inspection returned only filenames and presence/type booleans, never values. Used the existing venv to inspect Settings and package metadata, `git check-ignore`/`git ls-files` for the relevant paths, and one read-only local HTTP GET. No API keys, passwords, cookies, tokens or environment values are contained in this report.
