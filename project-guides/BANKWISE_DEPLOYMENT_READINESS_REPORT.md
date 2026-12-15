# BankWise Deployment Readiness Report

Date: 15 December 2026

## Decision

**NOT READY TO DEPLOY PUBLICLY.** Local deployment packaging and several production safeguards are prepared, but critical owner, infrastructure, data-protection, and authentication work remains. No public host was contacted and no deployment was performed.

## Prepared in the repository

- `deploy/compose.yaml` runs one SQLite-backed FastAPI instance and a Caddy HTTPS web edge. The backend has no published host port; SQLite, private documents, and Caddy certificate/configuration data use persistent named volumes.
- `deploy/Dockerfile.backend` runs the backend as a non-root user with a read-only container filesystem, dropped Linux capabilities, a writable private data mount, and one worker for SQLite.
- `deploy/Dockerfile.web` builds the existing Vite app and serves the static output through Caddy. `deploy/Caddyfile` configures HTTPS-by-domain, SPA routing, API proxying, and browser security headers.
- `.dockerignore` excludes local environments, data, documents, histories, test material, and build/dependency directories from image contexts.
- `.gitignore` ignores local deployment environment and Groq secret-file paths. Tracked environment-file scan found only `.env.example` files, not live `.env` files.
- Groq can be read from a backend-only secret file using `BANKWISE_GROQ_API_KEY_FILE`; the deployment container does not receive the API key through an environment variable or frontend code.
- `BANKWISE_DEPLOYMENT_ENVIRONMENT=production` requires `BANKWISE_COOKIE_SECURE=true`, an HTTPS `BANKWISE_FRONTEND_ORIGIN`, and `BANKWISE_ADMIN_ONLY_MODE=true`. Production CORS excludes the localhost development origins.
- `DEPLOYMENT.md` records host setup, configuration, bootstrap, private secret handling, and blockers.

## Verification performed

- Backend offline suite: **109 passed, 0 failed** using synthetic/disposable SQLite fixtures.
- Frontend tests: **20 passed, 0 failed**.
- Frontend lint: **passed**.
- Frontend production build: **passed**, 1,626 modules transformed.
- Browser smoke: **passed on serial rerun** using a disposable SQLite database, synthetic document, and disabled Groq. One concurrent run timed out while other build commands were running; the isolated rerun passed.
- Production configuration tests: HTTPS, secure-cookie, admin-only, CORS, and secret-file behavior passed.
- Compose YAML parsed locally; checks confirmed the backend has a persistent data volume and no host-published port.
- `pip check`: **no broken requirements**.
- `npm audit --offline`: **0 findings in available local audit data**; it may be stale and is not registry-current.
- Python vulnerability audit: **not run** because `pip-audit` is unavailable. No package was installed.
- Docker/Caddy validation and image builds: **not run** because the Docker CLI is not available in this environment.
- No real administrator password, live Groq call, DNS, HTTPS certificate, production host, or external service was tested in this deployment-preparation step.

## Blocking work before release

1. **Administrator MFA is missing.** Implement MFA with a reviewed enrollment, recovery, lost-device, and lockout procedure; test it before the admin interface is exposed publicly.
2. **Choose infrastructure and domain.** Supply an owner-controlled Linux host with Docker Compose, persistent local/block storage, DNS, firewall, operating-system patching, and a real domain. Caddy's TLS issuance cannot be validated until DNS resolves to that host and inbound ports 80/443 are available.
3. **Relocate and protect active data.** The current SQLite database, document files, and eight backups are under the OneDrive project tree. Current Windows ACLs inherit modify access for additional principals, so data confidentiality is not established. Plan a consistent backup, encrypted transfer, restore into the protected Docker volume, and verification of administrator access, document hashes, publication/audience settings, audit records, and file access. Do not include this data in Git or the image.
4. **Protect backups and test recovery.** Define encrypted off-host backups, retention, access control, and a successful restore drill. Existing backup files alone do not prove recoverability or encryption.
5. **Run current dependency and image checks.** Obtain a current Python package vulnerability report, current npm registry audit, and pin container base images by reviewed version/digest before release.
6. **Independent security review.** Review MFA, HTTPS cookies, authorization, CORS/CSRF, document audience/download access, rate limiting, secret handling, logs, Docker configuration, backup recovery, and the live deployment. Local tests are not a penetration test.
7. **Run target-host verification.** Validate Docker builds/Compose config, startup, health, HTTPS, browser login/logout, restart invalidation, Groq with a host secret (if enabled), public/private document boundaries, and the restored database on the selected host.

## Owner inputs needed

- A production domain and host provider/host details.
- A reviewed MFA method and recovery owner/process.
- Approval of a private data-transfer window and destination.
- Secure host-side provisioning of a Groq secret file if live Groq is required.
- An independent reviewer for release sign-off.

## Changes in this preparation stage

- `.dockerignore`
- `.gitignore`
- `DEPLOYMENT.md`
- `deploy/Dockerfile.backend`
- `deploy/Dockerfile.web`
- `deploy/Caddyfile`
- `deploy/compose.yaml`
- `deploy/.env.production.example`
- `backend/app/core/config.py`
- `backend/app/main.py`
- `backend/sqlite.env.example`
- `tests/test_local_configuration.py`
- `README.md`
- `project-guides/BANKWISE_DEPLOYMENT_READINESS_REPORT.md`

Earlier uncommitted assistant/RAG/session changes were preserved; they are not listed as new deployment-template work here.
