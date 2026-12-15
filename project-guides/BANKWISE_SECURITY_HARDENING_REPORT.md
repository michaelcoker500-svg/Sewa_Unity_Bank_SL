# BankWise Security Hardening Report

Date: 15 December 2026

## Summary

Local hardening and regression checks are complete for the changes below. BankWise is **not ready for public deployment**. Multi-factor authentication, HTTPS deployment, independent security review, and private data relocation/ACL review remain blockers.

## Completed locally

- **Restart logout:** `backend/tools/run_local.py` generates a new run identifier at each launch and shares it with the FastAPI process. Authentication checks the identifier cookie against the current run. Old sessions are rejected after a backend restart even if a browser restores its cookies.
- **Browser-session cookies:** The opaque login cookie no longer has a persistent `Max-Age`. Both the session and run cookies remain `HttpOnly`, `SameSite=Lax`, and use the configured `BANKWISE_COOKIE_SECURE` value. Logout deletes both cookies.
- **Production configuration guard:** `BANKWISE_DEPLOYMENT_ENVIRONMENT=production` now requires `BANKWISE_COOKIE_SECURE=true`, an HTTPS `BANKWISE_FRONTEND_ORIGIN`, and `BANKWISE_ADMIN_ONLY_MODE=true`. Local defaults remain development-compatible. `backend/sqlite.env.example` documents the production settings; no private environment file was edited.
- **Authorization regression coverage:** Existing tests verify role checks, public exclusion of internal documents, restricted-material access, and download authorization. A new restart test verifies that a prior cookie is rejected for a new backend run.
- **Operations evidence:** SQLite, documents, and backup paths resolve inside the project directory. Eight backup files were found. The current Windows ACL on `backend/data` and its backup directory includes inherited modify access for additional principals, so private ACL isolation is not established.

## Verification performed

- Backend: `python tools/run_tests.py` — **107 passed, 0 failed**. Tests use disposable SQLite and synthetic accounts/documents; they do not prove production security.
- Frontend: `npm --prefix frontend test` — **20 passed, 0 failed**.
- Lint: `npm run lint` — **passed**.
- Production build: `npm run build` — **passed** (Vite transformed 1,626 modules).
- Browser smoke: `node tools/browser_assistant_smoke.mjs` — **passed** for a disposable public assistant workflow using synthetic content; Groq was disabled. This was not a real-account login/restart browser test.
- Backend dependency consistency: `python -m pip check` — **no broken requirements**.
- Frontend dependency audit: `npm --prefix frontend audit --offline --json` — **0 reported vulnerabilities from the available local audit data**. Offline audit data may be stale and is not a current registry verification.
- `python -m pip_audit --version` — **not available** (`pip_audit` is not installed); no Python vulnerability audit was run.
- `git diff --check` — **passed**.

## Remaining deployment blockers

1. **No MFA:** Administrator login has no second factor. Add and test administrator MFA, including secure enrollment, recovery, and lost-device procedures, before public deployment.
2. **No HTTPS deployment:** The production startup guard is implemented, but no production host, TLS termination, domain, or deployment configuration has been set up or tested. Configure secure cookies only behind verified HTTPS.
3. **Private files are in a synchronized project folder:** The configured SQLite database, uploaded documents, and backups currently resolve within the OneDrive project tree. Move them to a dedicated local/private data directory using a verified backup-and-restore procedure; then restrict its ACL to the application owner and required system administrators. Do not just remove inherited ACL entries in place: OneDrive and the development runner currently rely on inherited access.
4. **Independent review:** No external penetration test or independent security review has been performed. Arrange one before exposing the application publicly.
5. **Python dependency vulnerability audit:** Install/use an approved scanner in a controlled development environment and review its current results. `pip check` only verifies dependency consistency.
6. **Owner browser verification:** Sign in using the real administrator credentials locally, verify sign-out, stop and relaunch the backend with `backend/tools/run_local.py`, and confirm that the previous browser session is rejected. The automated restart behavior is tested, but the owner's browser/password was not used.
7. **Backup recovery:** Backup files exist, but a restore drill and encryption-at-rest verification were not performed. Keep backups outside OneDrive until the private storage decision is completed.

## Production configuration contract

In the backend's private configuration file, set:

```dotenv
BANKWISE_DEPLOYMENT_ENVIRONMENT=production
BANKWISE_FRONTEND_ORIGIN=https://<approved-domain>
BANKWISE_COOKIE_SECURE=true
BANKWISE_ADMIN_ONLY_MODE=true
```

Do not use these production values with the local HTTP Vite URL. Production startup intentionally rejects insecure cookie/origin settings. Never place backend secrets in frontend environment files.

## Changes in this hardening step

- `backend/app/core/security.py`
- `backend/app/api/auth.py`
- `backend/tools/run_local.py`
- `backend/app/core/config.py`
- `backend/sqlite.env.example`
- `tests/test_sqlite_application.py`
- `tests/test_local_configuration.py`
- `project-guides/BANKWISE_SECURITY_HARDENING_REPORT.md`

The working tree already contained unrelated/uncommitted assistant and RAG changes before this hardening work. They were preserved and are not attributed to this report.
