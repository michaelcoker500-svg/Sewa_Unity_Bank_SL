# BankWise — Admin-only, public assistant and account verification

**Date:** 14 December 2026  
**Scope:** Local repository and active SQLite database only. No Supabase or PostgreSQL connection was made.

## Executive result

The application is now configured as a public information site with an anonymous document assistant and administrator-only sign-in. Customer/staff registration and login are disabled. The target address `brinakandeh@gmail.com` is absent from the active database; no account or password was created for it.

The assistant had two practical blockers: the active six-document library had no published versions, and the UI’s 401 handler described a rejected login as an expired session. The publication controls now work for the sole administrator, and failed logins are distinguished from expired sessions. When Groq fails during document answering, the backend returns the real permission-filtered excerpts and citations instead of discarding them or claiming a model answer.

**Current live-library status remains BLOCKED for public document answers:** all six documents are ready for review, but zero are approved or published. No source was automatically published. The actual Groq connection probe passed; a live answer grounded in the six originals was not tested because none is published.

## Architecture and login

- React/Vite calls only same-origin FastAPI `/api` routes.
- FastAPI owns password verification and opaque HttpOnly cookie sessions. Session tokens are stored hashed in SQLite. This is still local authentication, not Supabase Auth.
- SQLite is active; private originals are stored on the local filesystem.
- The backend loads `backend/.env.sqlite.local`. The configured Groq key remains backend-only. No secret values are included here.
- `admin_only_mode` is enabled. Only active administrator accounts can log in; registration endpoints are removed. The admin page can create administrator accounts only.
- The account-removal action deactivates sign-in and revokes sessions while preserving linked records for data integrity. It does not physically erase a user's history.
- On login failure, the client now reports an unavailable administrator sign-in rather than incorrectly raising “session ended.” A 401 from an authenticated request still correctly expires the session.

## Accounts verified in active SQLite

Email is the login identifier; the application has no separate username field.

| Email | Stored role | Current status | What it is for |
|---|---|---|---|
| `michaelcoker500@gmail.com` | admin | Active | Existing administrator account |
| `staff@bankwise.test` | staff | Inactive | Legacy/test staff record; sign-in disabled |
| `customer@bankwise.test` | customer | Inactive | Legacy/test customer record; sign-in disabled |
| `staff1@gmail.com` | customer | Inactive | Legacy record; stored role is customer despite the email text |

There is one active administrator and no active staff/customer accounts. The three legacy customer/staff rows were marked inactive to remove their sign-in access; any sessions were revoked (the inspection found none unexpired). Their rows and linked history were retained. Passwords were neither read nor reset. `brinakandeh@gmail.com` has no row in the active database, so there is no account to repair. Under the new design, staff sign-in is intentionally unavailable.

The three legacy rows are retained in SQLite for linked history but are excluded from the administrator account-list API and cannot sign in. The admin page now lists administrator accounts only. Physical deletion would remove or orphan history, so these legacy records were not purged.

## Six-document library

A read-only verification found six original files in private storage. Every file exists and its bytes match its stored SHA-256. Extraction status is `ready` for all six. Totals: **278 pages and 1,598 chunks**.

| Original filename | Audience metadata | Version status | Assistant result now |
|---|---|---|---|
| `SUB-FEE-004 Banking Fees, Charges and Commissions Schedule.pdf` | PUBLIC | review | Not retrievable until approved and published |
| `SUB-LOAN-002 Personal Loan Policy and Procedures.pdf` | PUBLIC | review | Not retrievable until approved and published |
| `SUB-LOAN-003 SME and Commercial Banking Loan Policy.pdf` | RESTRICTED | review | Excluded from ordinary retrieval |
| `SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.pdf` | PUBLIC | review | Not retrievable until approved and published |
| `SUB-OPS-005 Customer Account Opening and KYC Procedures Manual.pdf` | PUBLIC metadata; KYC flagged | review | KYC exclusion overrides PUBLIC; not retrievable |
| `SUB-PROD-001 Retail Banking Products and Services Handbook.pdf` | PUBLIC | review | Not retrievable until approved and published |

No document is published. The KYC record is excluded from ordinary retrieval and the normal document manager even though its audience metadata says PUBLIC. The SME source is RESTRICTED. Neither is made visible by this change.

## How the assistant publication workflow behaves

1. Sign in through **Administrator login**.
2. Open **Document Management** and choose **Edit access** for a source. The editor loads the administrator list and existing permission records; a backend integration test now covers those requests and saving the audience.
3. Select **PUBLIC** for content approved for anonymous visitors and all signed-in visitors. Select **ADMIN** for administrator-only knowledge. **RESTRICTED** is never used by ordinary assistant retrieval. Customer/staff audiences are disabled under the current admin-only design.
4. Save the audience. If a published source's audience changes, publication is withdrawn and fresh approval is required.
5. Click **Approve**, then **Publish**. Both are explicit administrator actions. A document in `review` or `approved` status is not retrievable; it must be `published`, processing-ready, not archived/deleted/KYC, and retrieval-enabled.
6. In an unauthenticated browser, open **Assistant**, keep **Answer type: Approved documents**, and ask a question supported by the published source. The API returns document and page citations. A PUBLIC original-file download remains a separate opt-in.

For a broad question such as “tell me about all the approved documents,” the backend now selects an opening chunk from each eligible published source, even if “approved” is misspelled. It still does not include drafts or unauthorized audiences.

## Groq and missing-key behavior

- `BANKWISE_GROQ_API_KEY` is loaded privately by FastAPI from `backend/.env.sqlite.local`; `BANKWISE_GROQ_CHAT_ENABLED` controls the feature. No browser key is used.
- A minimal live Groq completion **succeeded** during this run. That verifies provider connectivity and one model completion, but not answer accuracy against BankWise documents.
- If the key is missing, disabled, or the provider fails, a document question can still receive actual authorized source excerpts and citations after a source is published. The response labels the excerpt fallback. It does not claim a Groq answer occurred.
- General-education mode requires the configured provider and explicit consent; it will show a safe error if unavailable.
- Git ignores `backend/.env.sqlite.local`; the file is not tracked. Pushing source therefore does not upload the local key. Any hosted deployment must receive its own backend secret through that host's secret settings.
- **Credential-history issue:** a previous committed version of `backend/sqlite.env.example` contained a key. The working example has been sanitized, but the old value remains in Git history. Treat that old value as compromised and confirm it is revoked. Removing it from Git history requires a separate, deliberate history rewrite; this task did not rewrite history.

## Project cleanup

Removed only confirmed inactive/duplicate code:

- `frontend/backend/` — 17 tracked files duplicating an old backend snapshot, not imported by the canonical app.
- `frontend/frontend/` — 46 tracked files duplicating an old frontend/Supabase snapshot, not imported by the canonical app.
- `frontend/src/lib/supabase.js` — unused Supabase client helper.
- `frontend/src/services/data.js` — unreferenced mock/demo data service, including stale Supabase/Vector claims.

No private environment file, SQLite file, original PDF, document record, historical audit report, or user history was deleted. No active Supabase/PostgreSQL imports or SDK dependency remain in the canonical frontend/backend runtime. Older staging and review materials remain as historical records, not runtime configuration.

## Verification evidence

- Backend suite: **98 tests passed**, `tools/run_tests.py`. It includes local API/SQLite tests for admin-only login, public anonymous document retrieval after explicit publication, audience editing, citations, permission filtering, provider fallback, account deactivation, sessions and route authorization.
- Frontend suite: **18 tests passed**, including rejected login versus expired-session messaging.
- Frontend lint: **passed**, no reported warnings/errors.
- Production frontend build: **passed**, 1,626 modules transformed.
- Active assistant status endpoint: HTTP 200; **0 published sources** available; public document listing has **0** records.
- Live Groq probe: **passed** for one minimal provider completion. Live RAG over the six originals: **not tested**, because all six versions remain in review.
- Browser/manual workflow: **not run in this pass**. Backend API tests cover audience editing and anonymous RAG with a synthetic public fixture; the actual administrator should perform the UI publication and incognito question test.
- `git diff --check`: no whitespace errors. Git emitted only line-ending conversion notices.

## Current limitations and next actions

1. Review each original PDF in Document Management. Choose PUBLIC only where its contents are suitable for visitors. Keep the SME source RESTRICTED and KYC excluded unless an explicit security decision changes that policy.
2. For each public source, explicitly **Approve** and then **Publish**. Confirm the status changes to `published`.
3. Test the anonymous assistant in a private/incognito browser and verify citations and page numbers against the original PDF.
4. Confirm the previously committed Groq key has been revoked. Configure the active replacement in the hosting provider's backend secret store before deployment; do not add `.env` files to Git.
5. Use the active administrator email above for local login. Its password is the one already privately set; it was not inspected or changed.
6. To launch locally, use separate terminals:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
npm --prefix frontend run dev
```

Open the Vite URL printed in the terminal (normally `http://127.0.0.1:5173`).

**Not performed:** no account was created or password reset; no document audience/status was changed; no raw SQL script, schema migration, Supabase action, deployment, or browser workflow was performed. The three legacy login-access flags were changed to inactive through the local application database as requested; no row or linked history was deleted.

## Primary implementation files

Authentication and account policy: `backend/app/core/config.py`, `backend/app/core/security.py`, `backend/app/api/auth.py`, `backend/app/api/administration.py`, and `backend/app/main.py`.

Document and assistant behavior: `backend/app/documents/library.py`, `backend/app/api/documents.py`, `backend/app/api/routes.py`, `frontend/src/components/KnowledgeLibrary.jsx`, and `frontend/src/pages/AiBankingChatPage.jsx`.

Frontend access and login messaging: `frontend/src/App.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/AuthPage.jsx`, `frontend/src/services/api.js`, `frontend/src/components/LocalWorkspaces.jsx`, `frontend/src/components/Navbar.jsx`, and `frontend/src/components/Footer.jsx`.

Tests and guidance: `tests/test_sqlite_application.py`, `tests/frontend_api.test.mjs`, `README.md`, and `BANKWISE_REMAINING_ISSUES.md`.

Some unrelated files in the repository were already modified or untracked before this focused work; they were preserved. This report does not attribute those pre-existing edits to this task.
