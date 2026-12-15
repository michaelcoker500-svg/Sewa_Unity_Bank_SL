# BankWise document publishing and role registration report

Checkpoint: 13 December 2026. See `BANKWISE_PUBLIC_WEBSITE_FULL_FUNCTIONALITY_REPORT.md` for the full source inventory, route list, migration/test evidence and changed-file list.

## Status

**COMPLETE / VERIFIED locally:** document audience editing, review notes/history, independent approval/publication, explicit original-download controls, permission-filtered retrieval/Groq integration and separate customer/invited-staff signup. **BLOCKED for the actual six-source answer release:** independent administrator review/publication. No original was approved, published, reprocessed or reclassified by this task.

## Audience definition

Owner explicitly confirmed PUBLIC means visitors AND signed-in users. All answer sources must also be published, processing-ready, unarchived, retrieval-enabled, not deleted and not KYC.

| Audience | Anonymous | Customer | Staff | Admin |
|---|---|---|---|---|
| PUBLIC | Yes | Yes | Yes | Yes |
| CUSTOMER (signed-in shared knowledge) | No | Yes | Yes | Yes |
| STAFF | No | No | Yes | Yes |
| ADMIN | No | No | No | Yes |
| RESTRICTED | No | No | No | No |

RESTRICTED is excluded from ordinary AI even for admins or explicit original-file reader grants. Private original-file preview/download remains separately permission-controlled. Uploaders and administrators retain appropriate private preview access; no public URL exposes the private filesystem.

**PUBLIC knowledge and PUBLIC originals are different choices.** An approved PUBLIC source may answer anonymous questions without listing/downloading the full original. `public_download` must be explicitly true for public original listing/download, and absent configuration fails closed. Client citations suppress internal filenames/hash metadata unless original exposure was authorized. Changing classification or download exposure withdraws prior approval/publication for fresh independent review. No implicit publication occurs when changing an audience.

## Administration workflow

Open `/admin/documents` while signed in as an administrator:

1. Open metadata for the intended source. Choose PUBLIC, signed-in CUSTOMER, STAFF, ADMIN or RESTRICTED; enter description/category and retrieval setting. Keep the original-download checkbox off unless the whole original is approved for public exposure. Save. Published audience changes require confirmation and withdraw publication.
2. Preview the original and indexed chunks, including page references. Submit for review. Reprocessing verifies the private original hash, replaces its chunks transactionally and returns it to review rather than creating uncontrolled duplicate chunks.
3. A DIFFERENT administrator from the uploader reviews it, enters notes, and approves it. The uploader cannot approve or publish their own upload.
4. The independent authorized administrator explicitly publishes the approved ready version. Previous published versions retire; unpublish/archive removes answer eligibility. RESTRICTED publication is rejected.
5. Inspect the document audit view for actors, old/new audiences and status, revision, notes and timestamps. Test a supported question as each intended audience and an unsupported question.

The table includes title/category/uploader/upload time/status/audience/processing/pages/chunks/reviewer/time/notes/published time. Actions include view/download, metadata, chunk preview, review decisions, publish/unpublish/archive/reprocess and audit. Revision guards reject stale changes. Review authorization, verified session identity and role/ownership checks remain server-side; navigation is not a security boundary.

## Actual six-original status (read-only active inspection)

| Original filename | Pages | Chunks | Current audience | Current version state |
|---|---:|---:|---|---|
| SUB-FEE-004 Banking Fees, Charges and Commissions Schedule.pdf | 35 | 215 | PUBLIC | review / ready |
| SUB-LOAN-002 Personal Loan Policy and Procedures.pdf | 44 | 245 | RESTRICTED | review / ready |
| SUB-LOAN-003 SME and Commercial Banking Loan Policy.pdf | 47 | 251 | RESTRICTED | review / ready |
| SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.pdf | 49 | 296 | RESTRICTED | review / ready |
| SUB-OPS-005 Customer Account Opening and KYC Procedures Manual.pdf | 51 | 345 | RESTRICTED | review / ready |
| SUB-PROD-001 Retail Banking Products and Services Handbook.pdf | 52 | 246 | PUBLIC | review / ready |

**VERIFIED:** 278 pages, 1,598 chunks, all six originals and private copies hash-match the recorded source manifest. Page offsets, extracted text hashes, FTS search and citation IDs/title/page metadata pass. No approved published source from these six exists; public original list is empty. Two PUBLIC audience choices are not publication. Their existing choices were preserved.

The active verifier uses read-only role-policy probes, not the owner's authenticated sessions. Role sessions and lifecycle were exercised using isolated accounts and disposable documents. Active original-source Groq answers are **NOT TESTED / BLOCKED** until independent approval. One administrator currently exists and uploaded these originals. No reviewer account was invented or created, and no role/password was changed by this task.

## AI enforcement and live evidence

**VERIFIED in automated tests:** audience filtering is applied in SQLite before returning text; ownership/conversation/citation association, revocation, processing/publication/version state and KYC/restricted exclusions remain checked. Before sending excerpts externally, the read snapshot is refreshed and current user/session/source permissions are revalidated, including chunk-version/content hashes; post-provider validation remains. Changed/revoked sources cannot be saved as apparently valid answers. Provider consent is explicit; missing sources remain an honest no-approved-evidence response and create the existing review record.

Published permitted CUSTOMER/STAFF/ADMIN sources can now be synthesized by Groq for their authorized audiences with consent. Cross-role cases and revocation immediately before the provider call passed mocked tests. **Real-provider VERIFIED:** disposable independently reviewed PUBLIC evidence produced an answer with its actual title/page citations through FastAPI; actual anonymous Chrome general-education question returned200 and displayed a Groq answer. These successes do not certify private-original answers or claim semantic answer accuracy for the six unreviewed PDFs. General education is labelled separately from document-backed bank information.

## Registration, roles and account preservation

**COMPLETE / VERIFIED:** `/register/customer` creates customer only; `/register/staff` requires an email-bound admin invitation. Both validate identity/password/confirmation and use native sessions. No public admin registration or client-selected role exists. `/login/customer` and `/login/staff` are distinct; customer credentials are rejected at the staff pathway and the unsuitable session is cleared.

At `/admin/staff-invitations`, an active admin issues an expiring single-use invitation. Only its SHA-256 hash is stored. The raw token is shown once, masked, for private delivery; it is never put in a URL, audit log or list response. Existing accounts are not silently upgraded. Invites require matching email, valid expiry, non-revoked/non-used status and an issuer who is still an active admin. Serialized SQLite writes make concurrent redemption single-use. Invalid/expired/revoked/reused invitations, privilege injection and concurrency passed unit/API tests. Chrome verified invitation creation -> staff signup -> staff portal with no customer simulated account. No delivery email is claimed.

Existing last-admin protections and privileged user-management checks remain. Public signup cannot self-assign staff/admin; ordinary users cannot issue invitations. Active accounts are preserved: read-only inspection currently counts one admin, one staff and two customers. Existing row/password/session preservation was proved at active v3 migration. Synthetic test accounts are isolated and not a replacement for owner accounts. The owner's admin password was not requested or reset.

## Schema, files and test evidence

Additive v3 migration adds `staff_invitations`, `contact_messages`, `contact_responses`, `publication_revisions`, using consistent backup, serialized atomic migration and FK checks. Existing source/session/account/catalog data stayed unchanged during upgrade. Document download policy and catalog publication metadata reuse AppSetting; no six-document rewrite or cloud schema change occurred. Recovery is documented in `BANKWISE_SQLITE_V3_MIGRATION.md`.

Core implementation: `backend/app/api/documents.py`, `onboarding.py`, `auth.py`, `routes.py`, `backend/app/documents/library.py`, `services/local.py`, `ai/groq_service.py`, models and migrations; frontend `KnowledgeLibrary.jsx`, `PublicAdministration.jsx`, `AuthPage.jsx`, `AuthContext.jsx`, `App.jsx`, `Sidebar.jsx`, `AiBankingChatPage.jsx`, `services/api.js`. Complete changed-file list is in the companion public-website report.

**VERIFIED:** 90 backend tests (83.827s); 14 frontend tests; zero runtime-source lint warnings/errors; production build; extended Chrome lifecycle/portal/contact/catalog/CMS/invitation/mobile workflow. Logs and live-provider JSON evidence are named in the companion report. Initial sandbox provider503 connection error is distinguished from the successful permitted real network request. Node experimental VM and TestClient deprecation warnings remain disclosed. Full active-owner browser authentication, six-original answer accuracy and production deployment are **NOT TESTED**.

## Ordered remaining actions

1. Owner: arrange a second authorized administrator privately using existing protected account management. Do not share passwords in chat, change the uploader just to bypass review, or request automatic approval.
2. Independent reviewer: inspect each original and choose its permitted audience and separate original exposure. Keep internal/KYC policies restricted unless genuinely approved for broader access. Explicitly approve then publish only suitable sources.
3. Verify real original-document questions and missing-information questions as visitor/customer/staff/admin, including citations and withdrawal/revocation behavior. Until then no claim of six-source live RAG completion.
4. Supply approved public bank content through CMS/catalog and configure external email only if needed. Continue educational-only operation; no real transfers/lending.

Frontend http://127.0.0.1:5173 ; backend http://127.0.0.1:8001 . Only verified affected backend was reloaded; Vite remained running. No Supabase/PostgreSQL access, cloud migrations, original PDF edits, account reset or automatic source publication occurred.
