# BankWise public website functionality report

Checkpoint: 13 December 2026. SQLite / FastAPI / React / Vite. Educational simulation only.

## Result

**COMPLETE / VERIFIED locally:** shared public document listing, real contact persistence and protected management, versioned product/fee publication, product details, structured About editing, separate invitation-based staff registration, native session/client wiring, document audience administration and scoped assistant integration. Relevant API, permission and Chrome tests passed. **PARTIAL for release:** owner-approved bank content, independent publication of the originals, production deployment and external email delivery remain outstanding. Page existence alone is not treated as completion.

## Initial findings and preservation

The clean starting commit f064cd6 mixed old frontend Supabase/demo/port-8000 files with the newer native SQLite backend. This was verified in actual source, not inferred from historical reports. Native route/client/auth/chat/catalog/dashboard code was recovered from existing project snapshots and reconnected. Working brand CSS was recovered from the previous verified build; hero assets and the existing banking visual structure were preserved. No new visual design was substituted.

`history/PRE_PUBLIC_WEBSITE_COMPLETION_SOURCE.zip` preserves pre-edit runtime source without environment files. `history/PUBLIC_COMPLETION_SOURCE_INVENTORY.json` records the 76 runtime source files inspected; the initial findings are in `BANKWISE_PUBLIC_WEBSITE_INITIAL_INSPECTION.md`. Inactive nested project copies and unused historical Supabase files remain preserved; they are not runtime imports. No claim is made that every historical file was removed.

## Public features

| Feature | Status and evidence |
|---|---|
| Documents | COMPLETE / VERIFIED: backend permission-filtered list; title, description, category, date, MIME and size; search, category, sorting, ten-row client pagination, view/download, empty/error states. Only approved/published PUBLIC sources with an explicit original-file download opt-in appear. PUBLIC AI knowledge does not require original-file exposure. Missing policy defaults to no original download. |
| Contact | COMPLETE / VERIFIED for internal handling: validated real SQLite save, honeypot, rate limit, success/error, optional product enquiry prefill. Staff/admin search, status, assignment, revision conflicts and response history. Staff see only unassigned or self-assigned enquiries. Customers cannot read management records. No email is sent or falsely reported sent. External delivery is NOT IMPLEMENTED. |
| Fees | COMPLETE / VERIFIED: typed fixed/percentage/text/conditional fields; SLE, ranges, conditions, effective/expiry dates, public search/category/table. Admin save creates draft; approve and publish are explicit; history and archive/unpublish work. Existing educational examples remain labelled. Verified bank rates still require owner input. |
| Products | COMPLETE / VERIFIED: backend lists/search/category, detail route, benefits/features/eligibility/required documents/terms/FAQ, related public sources and fees, contact prefill. Missing approved details are disclosed. New drafts do not alter live values; approve/publish is explicit. |
| About | COMPLETE / VERIFIED editing/rendering: structured owner-editable sections, plaintext safe rendering, previews, revisions, archive and explicit publication. Verified bank history/mission/vision/values/leadership/community information must be supplied; no fabricated bank claims were seeded. |
| FAQ and shared content | COMPLETE / VERIFIED: public search/category and admin create/edit/archive/publish/history, permission and revision guards. No unverified questions/answers were invented. |
| Navigation / design | VERIFIED: public pages remain anonymous, public header/mobile menu/keyboard controls, shared footer, soft-sand/green brand and existing hero preserved. Five completed public sections fit 360px; home checked at 360/768/1280px. Not an exhaustive accessibility certification. |
| Existing portals | VERIFIED in disposable Chrome workflows: customer registration/session restoration/ledger, staff/admin login and 20+ portal routes. This is distinct from logging into the owner's administrator account. |

## API contracts used

Existing routes retained or extended: GET `/api/products`, GET `/api/fees`, GET `/api/public/documents`, GET `/api/public/content`, GET/POST/PATCH `/api/admin/products` and `/api/admin/fees`, GET/POST/PUT `/api/admin/content`, document upload/review/metadata/download routes, native auth and assistant routes.

New routes: GET `/api/products/{id}`; POST `/api/public/contact`; GET `/api/staff/contact-messages`; PATCH `/api/staff/contact-messages/{id}`; GET/POST `/api/staff/contact-messages/{id}/responses`; POST `/api/admin/products/{id}/publication` and `/fees/{id}/publication`; GET corresponding `/history`; GET `/api/admin/content/{id}/history`; GET/POST `/api/admin/staff-invitations`, DELETE `/api/admin/staff-invitations/{id}`; POST `/api/auth/register/customer` alias and `/api/auth/register/staff`; GET `/api/documents/{document_id}/audit`.

Frontend uses same-origin `/api`, HttpOnly session cookies and the existing CSRF request header. Errors remain visible with no silent demo fallback. `/register/customer` and `/register/staff` are separate pathways. Server-side role/ownership checks remain authoritative.

## SQLite migration and active verification

**COMPLETE / VERIFIED:** additive schema v3 introduces `staff_invitations`, `contact_messages`, `contact_responses`, `publication_revisions` and declared constraints/indexes. Existing models store publication metadata in AppSetting and preserve existing Product/Fee/PublicContent structures. Upgrade uses consistent backup, BEGIN IMMEDIATE, foreign-key checks, atomic version update and idempotent repeat startup. See `BANKWISE_SQLITE_V3_MIGRATION.md` for dependencies and recovery requirements.

The active v2-to-v3 upgrade was applied only after disposable tests. `history/PUBLIC_COMPLETION_ACTIVE_UPGRADE.json` records exact comparison of existing users/password hashes/sessions/accounts/transactions/documents/chunks/FTS/catalog/settings before and after: unchanged. A private pre-v3 backup was created. No customer data reset, role/password edit, source approval/publication or artificial bank-content seed was performed by this task.

Subsequent read-only active verification found six originals, 278 pages, 1,598 chunks, matching original/private-copy hashes, exact page offsets, searchable FTS and citation metadata. Two source audiences are now PUBLIC and four RESTRICTED, all still review/unpublished. These current administrator choices were preserved. Active account counts are one admin, one staff and two customers; no account was created by the agent in the active database this turn. Tests create synthetic accounts only in disposable databases.

## Test evidence

| Check actually run | Result and scope |
|---|---|
| ` .\backend\.venv\Scripts\python.exe tools/run_tests.py` | VERIFIED: 90 passed in 83.827s. Disposable SQLite; external network denied; provider calls mocked. Log: `history/PUBLIC_COMPLETION_FINAL_BACKEND_TESTS.log`. |
| `npm --prefix frontend test` | VERIFIED: 14 passed, 0 failed. API/session/error/body/registration/publication contracts. Node experimental VM warning remains. |
| `npm --prefix frontend run lint` | VERIFIED: 0 warnings/errors for runtime `src`. Inactive nested historical project copies are intentionally excluded. |
| `npm --prefix frontend run build` | VERIFIED: production build passed in 8.23s, 1,631 modules. JS 422.96 kB, CSS 87.15 kB before gzip. |
| `node tools/browser_smoke.mjs` | VERIFIED: actual Chrome + separate FastAPI/Vite + disposable SQLite. Public/contact/catalog/CMS/invitation/document/session/role workflows, mobile layouts, no unhandled exceptions. Log: `history/PUBLIC_COMPLETION_CHROME_TESTS.log`. |
| `tools/verify_active_library.py` | VERIFIED against configured active SQLite opened read-only: six originals and draft/audience boundaries. Authenticated active-owner login NOT TESTED. |
| `tools/verify_live_rag.py --live` | VERIFIED: real Groq through actual anonymous assistant route with independently approved disposable PUBLIC text source; actual title/page citations. Active originals/database untouched. Initial sandbox connection error503 was resolved by the permitted network execution, not hidden. |
| `node tools/browser_live_assistant.mjs` | VERIFIED: actual running 5173 -> 8001 -> Groq, anonymous Chrome, explicit consent, general educational question displayed, HTTP200. No document sources sent. Screenshot: `history/AI_ASSISTANT_LIVE_PUBLIC.png`. |
| Active backend and Vite proxy | VERIFIED: health connected; products, fees, public document list and assistant status HTTP200 through both ports. Public originals count0; provider configured. `history/PUBLIC_COMPLETION_RUNNING_ENDPOINTS.json`. |

Earlier failures were investigated rather than suppressed: old publication/download/migration assertions were updated for explicit requested semantics; a source-import build mismatch was fixed; actual frontend lint warnings were corrected; browser test-helper syntax was corrected. The old active verifier's all-RESTRICTED assertion failed when current administrator choices changed; it now records valid audiences and verifies the still-unpublished boundary without altering those choices. The suite was rerun after final runtime corrections. FastAPI TestClient emits a dependency deprecation warning; no compatible dependency migration was attempted as unrelated scope.

## Configuration and running services

Backend: http://127.0.0.1:8001 . Frontend: http://127.0.0.1:5173 . Correct existing Vite was retained. Only the verified BankWise backend tree was reloaded to activate tested changes; no unrelated process was stopped. SQLite health is connected.

Backend loads ignored `backend/.env.sqlite.local` using Pydantic Settings; Groq remains backend-only. Matching private-key entries accidentally present in `backend/.env.example` and `backend/sqlite.env.example` were emptied after confirming the active private copy was preserved. Presence-only checks found the active key was not in either template in local HEAD. No secret value appears in these reports or source backups. Original cloud `.env` files and frontend private environment files were not modified.

For a later manual start, first stop your previous BankWise servers in their own terminals to avoid duplicates. From the project root, use separate terminals:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

## Remaining owner actions and limitations

1. Provide approved bank product/fee/About/contact information through `/admin/products`, `/admin/fees` and `/admin/content`. Draft, preview, approve and publish where applicable. Do not use educational bootstrap examples as real Sewa Unity Bank terms.
2. Arrange a separate authorized administrator to review the six originals. The sole current administrator uploaded them and cannot self-approve. Review each audience individually; KYC/internal policies must not be made PUBLIC merely to generate answers.
3. Verify owner-admin sign-in and actual publication choices privately. No password was requested or reset. Re-test original-source answers/citations after independent approval.
4. External email delivery, OCR/legacy DOC, production TLS/disk controls/resource-isolated parsing and exhaustive security/accessibility/load testing remain outside this local completion. FTS5 keyword retrieval is implemented, not vector embeddings.

## Changed runtime/test files

The following list identifies actual current changed/new runtime/test paths, including restored native files. It is not a claim that all historical sources were audited line by line.

- `backend/.env.example`
- `backend/app/ai/groq_service.py`
- `backend/app/api/administration.py`
- `backend/app/api/auth.py`
- `backend/app/api/content.py`
- `backend/app/api/documents.py`
- `backend/app/api/routes.py`
- `backend/app/database/initialize.py`
- `backend/app/database/migrations.py`
- `backend/app/documents/library.py`
- `backend/app/main.py`
- `backend/app/models/banking.py`
- `backend/app/services/local.py`
- `frontend/index.html`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/components/AdministrationWorkspaces.jsx`
- `frontend/src/components/BankMark.jsx`
- `frontend/src/components/Footer.jsx`
- `frontend/src/components/KnowledgeLibrary.jsx`
- `frontend/src/components/LocalWorkspaces.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/Sidebar.jsx`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/index.css`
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
- `frontend/src/pages/PersonalLoanCalculatorPage.jsx`
- `frontend/src/pages/PublicPages.jsx`
- `frontend/src/pages/SavingsCalculatorPage.jsx`
- `frontend/src/pages/SmeLoanCalculatorPage.jsx`
- `frontend/src/pages/StaffDashboard.jsx`
- `frontend/src/pages/StaffDocumentsPage.jsx`
- `frontend/src/pages/StaffUnansweredPage.jsx`
- `frontend/src/pages/SupportPage.jsx`
- `frontend/src/services/api.js`
- `frontend/vite.config.js`
- `tests/frontend_api.test.mjs`
- `tests/test_sqlite_application.py`
- `tests/test_sqlite_migration.py`
- `tools/browser_smoke.mjs`
- `tools/run_tests.py`
- `tools/verify_active_library.py`
- `backend/app/api/catalog.py`
- `backend/app/api/contact.py`
- `backend/app/api/onboarding.py`
- `backend/app/services/publication.py`
- `frontend/src/components/ManagedCatalog.jsx`
- `frontend/src/components/PublicAdministration.jsx`
- `frontend/src/pages/ProductDetailPage.jsx`
- `tests/test_publication_onboarding.py`
