# BankWise full stabilisation and functionality report

Date: 13 December 2026, Africa/Freetown. Repair and targeted reversal of existing React/Vite/FastAPI/SQLite application. No new application feature phase.

## 1. Overall result

**COMPLETE AND VERIFIED for the implemented rollback and document-editing regression workflows. IMPLEMENTED BUT NOT FULLY VERIFIED for an unrestricted claim that every application action on every device is correct.** The exact earlier browser freeze was not captured before this investigation; specific unsafe editor transitions and excessive preview rendering were identified in actual source and repaired. The repaired two-document workflow passed actual Chrome testing without browser exceptions.

Owner confirmed that the glitch concerns documents inside BankWise, and explicitly requested removal of voice controls too. The recent education/global-search/expanded dashboard UI was withdrawn. Existing accounts, passwords, sessions, banking records, original PDFs, indexed source content, native authentication, staff invitations, secure publication controls and Groq were preserved.

## 2. Safe baseline and history review

**COMPLETE AND VERIFIED:** repository root `C:/Users/micha/OneDrive/Desktop/Sub_applicatio_BankWise`, branch `main`. Recent commits inspected: `f064cd6` (FastAPI/SQLite), `b3a593c` and `c93f559` (older Supabase connection), `37ac071` and `d62e6cf`. The working tree already contained substantial uncommitted work from earlier stages. No reset/clean, indiscriminate commit revert, commit or GitHub push was performed.

The Groq discussion stages do not correspond to new individual commits; source checkpoints provide the actual comparison. Compared current source against `history/PRE_DEADLINE_STABILIZATION_SOURCE.zip` and earlier `history/PRE_COMPLETION_SOURCE.zip`, `PRE_PUBLIC_WEBSITE_COMPLETION_SOURCE.zip`, `PRE_SQLITE_SOURCE.zip`, plus latest implementation reports. `history/STABILISATION_CHANGE_REVIEW.json` records changed existing source files from the pre-deadline checkpoint; added optional files and their current inactive status are documented below. This is not a claim that every historical copy was executable or approved.

Before editing, created `history/PRE_FULL_STABILISATION_20261213T204842Z.zip` containing current runtime/test source, with no environment files, database or original PDFs. A consistent private SQLite backup was also created at `backend/data/backups/pre-stabilisation-20261213T204842Z.sqlite3`. Schema remains3. Original uncommitted work is recoverable in the source checkpoint; no source file was deleted.

Historical nested copies remain: `frontend/frontend/` (46 non-package files inspected by inventory) and `frontend/backend/` (17). They are not imported by the canonical running application. Starting an old nested project could show a different UI, so use the documented project-root commands only. They were not deleted based on appearance.

## 3. Change review and reversals

| Area | Status | What changed / what was retained |
|---|---|---|
| Recent optional voice UI | COMPLETE AND VERIFIED | Removed microphone, speech playback and voice settings from active chat by restoring its pre-upgrade native interface. Voice source files remain inactive in the checkpoint/repository; not falsely reported as runtime functionality. |
| Education/global search | COMPLETE AND VERIFIED | Removed navigation/routes and active API router for the recently introduced learning/search surfaces. Running APIs now return404. Source and previously saved values remain preserved. No data deletion was required. |
| Expanded dashboards/navigation | COMPLETE AND VERIFIED | Restored pre-deadline customer/staff/admin presentation and public navigation without extra learning/recent-activity panels. Kept the correction removing the hardcoded8.5% yield. Current balances/transactions come from saved simulated records. |
| Login design | COMPLETE AND VERIFIED for restoration/function tests; PENDING owner visual acceptance | Recovered the earlier two-panel branded layout from the preserved native login source, adapted to the existing native session/customer/staff-invitation handlers. See section4. |
| Working security/API fixes | COMPLETE AND VERIFIED | Retained backend authorization, private storage, independent document review, failed-request rate accounting, safe provider errors, native API client, contact/catalog persistence and working history pagination/rename. These were not blindly removed along with optional UI. |
| Document editing and public visibility | COMPLETE AND VERIFIED | Targeted repairs described below; no original record reclassification or publication. |

## 4. Login restoration evidence

The task-start login was3912bytes and already identical to the pre-deadline snapshot: its simplification predates the voice-stage changes. Earlier saved native login source in `PRE_COMPLETION_SOURCE.zip` was11835bytes and contained the two-column brand/form composition. The earlier `PRE_PUBLIC_WEBSITE_COMPLETION_SOURCE.zip` also contains that fuller presentation. Therefore blindly restoring the latest pre-voice login alone would not correct the reported login change.

Restored the preserved desktop two-panel layout and stacked mobile layout, green/white/neutral palette, Sewa Unity Bank identity, labelled email/password form, recovery and registration navigation. Kept current validation, optional phone, password confirmation, staff invitation token and customer/staff entry paths; no public administrator signup. Omitted stale JWT/RLS claims from the old copy because native FastAPI cookie sessions are authoritative. No purple/pill/emoji design or new marketing claims were introduced.

**COMPLETE AND VERIFIED:** Chrome registration/login for each role, protected navigation, staff invitation flow, logout and responsive login fields. Screenshots: `history/RESTORED_LOGIN_DESKTOP.png`, `history/RESTORED_LOGIN_MOBILE.png`; desktop screenshot was visually inspected. **PENDING:** owner confirmation that this preserved source composition is the intended approved visual reference. No unsupported claim of pixel-identical matching to an unspecified screenshot is made.

## 5. Document access policy

**COMPLETE AND VERIFIED in direct APIs, isolated browser workflows and real-provider tests:**

| Audience / state | Anonymous | Customer | Staff | Admin |
|---|---|---|---|---|
| Approved published PUBLIC knowledge | Yes | Yes | Yes | Yes |
| Approved published CUSTOMER/shared signed-in knowledge (existing option retained) | No | Yes | Yes | Yes |
| Approved published STAFF knowledge | No | No | Yes | Yes |
| Approved published ADMIN knowledge | No | No | No | Yes |
| RESTRICTED/unpublished/review/rejected/archived ordinary AI retrieval | No | No | No | No |

Existing private management permissions are separate: administrators may inspect/manage originals; staff may inspect their own private uploads where already authorized. Legacy explicit private-original reader grants do not enable ordinary RESTRICTED RAG. This preserves staff upload workflows without exposing private material to ordinary website/search/AI access.

**Corrected visibility mismatch:** the public document list previously required original-download authorization, so approved PUBLIC knowledge could answer AI questions but disappear from the public page. Published PUBLIC information now appears in the public listing regardless of the original-download flag. Cards expose title/description/version/category and an assistant link. `can_download` controls actual View/Download buttons; filename is omitted where public original downloading is not permitted. Direct original-download requests remain server-denied when the flag is false. Version listing follows the same information/download separation. PUBLIC audience alone never publishes a draft.

The administrator checkbox now describes original downloading, not whether the knowledge card is publicly listed. Audience/download changes retain the existing withdrawal/fresh-independent-review requirement; uploader self-approval/publication is denied. No original PDF was automatically approved, published, reclassified or reprocessed.

## 6. Multiple-document glitch diagnosis and repair

**Source-confirmed defects:**

- `KnowledgeLibrary.run()` refreshed the entire list even after read-only editor/chunk/audit/download actions. `useResource()` returned null data during each refresh, removing/recreating rows and upload options unnecessarily.
- A single metadata editor could silently replace unsaved fields when another document was opened. It lacked a discard confirmation and a clearly keyed edit session.
- Chunk preview rendered the complete extracted result, potentially hundreds of text articles and hundreds of thousands of characters at once.
- A successful upload cleared React's selected-file state but left the native file input holding the previous selection, creating confusing subsequent upload behavior.

**COMPLETE AND VERIFIED repairs:**

1. Read-only actions no longer refresh the document list. Successful mutations explicitly request refresh. The resource hook keeps the current loader's data visible during refresh; it still hides old data when the loader changes, preserving stale-response/filter boundaries.
2. Each editor is keyed by document ID and visibly identifies its target. Switching away from a dirty editor requires explicit discard confirmation. Cancelling preserves the first draft. Server saves retain document ID and expected revision; concurrent same-revision edits yield one success and one409 rather than overwriting each other.
3. Document forms are disabled during the active operation; stale409 responses tell the user to cancel/reopen rather than implying a save succeeded.
4. Chunk preview uses25-row pages with total/offset and Next/Previous. The backend enforces query bounds and admin permission. Existing read-only verification callers retain their full-check default.
5. Successful upload resets both selected-file state and the browser's native input. Supported upload remains explicitly one original at a time; bulk simultaneous editing/upload is NOT IMPLEMENTED or claimed. Two independent documents can be uploaded and edited sequentially without a page reset.

**Actual Chrome regression:** uploaded Editor Alpha and Editor Beta into disposable storage; opened Alpha, edited an unsaved title, cancelled switching to Beta and confirmed Alpha draft remained; then confirmed switching, saved only Beta, and checked Alpha/other states in the database-backed API. Opened Alpha's large indexed text and confirmed25 preview articles, then page26 onward. No unhandled browser exception. This verifies the repaired workflow; it does not retrospectively prove the sole cause of the owner's earlier uncaptured freeze.

## 7. Groq assistant

**COMPLETE AND VERIFIED:** restored simpler typed chat, safe loading/error/manual retry, citations and source/general-education distinction. Existing backend-only key remains in ignored native configuration. Ordinary questions have no administrator approval workflow. Existing external-processing consent remains a conversational privacy choice, not administrator approval per question. Restricted/unpublished/KYC evidence remains excluded before Groq; post-provider revocation checks remain.

A real anonymous question succeeded through running Vite -> FastAPI -> Groq with HTTP200. Real provider tests for independently approved disposable PUBLIC, STAFF and ADMIN sources returned answers and actual title/page citations; unauthorized roles could not retrieve their private evidence. No active original PDF was published or sent for those tests. Missing configuration, timeout, authentication/rate/connection errors and safe messages passed mocked tests; failures are not fake successful answers. Voice controls are intentionally inactive by owner request.

## 8. Section-by-section results

| Section | Status | Evidence / limits |
|---|---|---|
| Public Home/About/Products/Fees/Documents/Contact/FAQ/legal pages | COMPLETE AND VERIFIED in tested local flows | Anonymous navigation, real contact save, CMS/catalog draft/approve/publish, public display/detail links, filters, responsive layout; no invented bank data. PUBLIC information cards/download separation tested directly. |
| Customer registration/login/logout/profile/session/dashboard | COMPLETE AND VERIFIED using synthetic disposable accounts | API and Chrome native role/session/owned-ledger flows; real saved simulated activity, no fabricated account data. Actual owner's password login remains PENDING owner rehearsal. |
| Staff invitation/signup/dashboard/document/support access | COMPLETE AND VERIFIED using synthetic disposable accounts | Expired/reused/revoked/concurrent invite checks, actual invitation ->signup->staff portal, role-denied admin operations and permitted-source tests. |
| Administrator users/documents/contact/products/fees/About/publication/audit | COMPLETE AND VERIFIED for tested operations | Existing protected APIs and Chrome form saves; revision checks, independent review and last-admin protections remain. Audit interfaces remain read-only. |
| Assistant configuration | COMPLETE AND VERIFIED for existing operator configuration | Enabled/key presence and actual real calls confirmed without showing secret values. Operator controls private backend configuration; there is no frontend key-entry or per-question admin approval. |
| Every possible button/state/browser/device | IMPLEMENTED BUT NOT FULLY VERIFIED | Broad smoke coverage and new two-editor regression passed; exhaustive interaction/accessibility/load certification not claimed. |
| Six actual originals supplying approved AI answers | BLOCKED | All remain awaiting independent review. Their absence from public RAG is expected and was not bypassed. |
| Removed optional education/search/voice UI | COMPLETE AND VERIFIED withdrawal | No active module import or navigation link; education/search APIs404. Preserved source/data remain available for recovery, not advertised as active features. |

## 9. Backend, database and original preservation

**COMPLETE AND VERIFIED:** canonical frontend calls same-origin `/api`, proxied to8001; FastAPI uses native sessions, SQLite schema3 and private local files. Runtime import graph contains41 local frontend modules, with no active Supabase/demo service/port8000 imports and no voice/discovery modules. No Supabase/PostgreSQL was restored. Only the verified affected BankWise backend tree was reloaded; correct Vite remained running. No unrelated process was terminated or duplicate active server started.

The private pre-task backup and active database pass SQLite integrity checks and have zero foreign-key violations. A disposable restore of that backup succeeded, also with1,598 chunks. Checkpoint comparison confirms every existing user/password hash, document, version, chunk, audit, simulation-account and transaction row unchanged. Current counts at inspection:4 users,6 documents,6 versions,1,598 chunks,53 audit rows,2 simulation accounts and zero simulated transactions. No active user was created/deleted or password/role changed by this task. No schema migration/reset was executed.

An initial disposable-restore helper failed cleanup on Windows because a connection context manager did not close the file handle. The helper was corrected with explicit closing, rerun successfully and its exact temporary leftover removed. This was not an active-database restore or application-data failure.

Originals verified read-only:

| Source | Pages | Chunks | Audience | State |
|---|---:|---:|---|---|
| SUB-FEE-004 Banking Fees, Charges and Commissions Schedule.pdf | 35 | 215 | PUBLIC | review / ready |
| SUB-LOAN-002 Personal Loan Policy and Procedures.pdf | 44 | 245 | RESTRICTED | review / ready |
| SUB-LOAN-003 SME and Commercial Banking Loan Policy.pdf | 47 | 251 | RESTRICTED | review / ready |
| SUB-LOAN-006 Loan Repayment, Default and Recovery Policy.pdf | 49 | 296 | RESTRICTED | review / ready |
| SUB-OPS-005 Customer Account Opening and KYC Procedures Manual.pdf | 51 | 345 | PUBLIC | review / ready |
| SUB-PROD-001 Retail Banking Products and Services Handbook.pdf | 52 | 246 | PUBLIC | review / ready |

Totals278 pages and1,598 indexed chunks. Original/private-copy hashes, extracted text hashes, page offsets, FTS and citation metadata pass. Current audience selections were preserved. PUBLIC-labelled originals are still review/unpublished. Public original count remains0 in the active database.

## 10. Tests actually executed

| Command/check | Status and actual result |
|---|---|
| `.\backend\.venv\Scripts\python.exe tools/run_tests.py` | COMPLETE AND VERIFIED:99 tests,87.006s, all passed. Isolated SQLite, network disabled. Covers auth/invitations/roles/publication/download/RAG/citations/revocation/contact/catalog/About/migrations/concurrency plus new editor/preview regressions. Log `history/STABILISATION_BACKEND_TESTS.log`. |
| `npm --prefix frontend test` | COMPLETE AND VERIFIED:16 active API-client tests passed. Removed voice is not counted as runtime coverage; its old tests/source remain preserved. Log `history/STABILISATION_FRONTEND_TESTS.log`. |
| `npm --prefix frontend run lint` | COMPLETE AND VERIFIED:zero warnings/errors for runtime source. `history/STABILISATION_LINT.log`. |
| `npm --prefix frontend run build` | COMPLETE AND VERIFIED:1,631 modules;7.19s; JS430.10kB/CSS87.41kB before gzip. `history/STABILISATION_BUILD.log`. |
| `node tools/browser_smoke.mjs` | COMPLETE AND VERIFIED:real Chrome + isolated FastAPI/Vite/SQLite; all three role portals and public management flows, two actual document uploads/edit switches, chunk pagination, desktop/mobile login screenshots and no unhandled exceptions. `history/STABILISATION_CHROME_TESTS.log`. |
| `tools/verify_live_rag.py --live` | COMPLETE AND VERIFIED:real Groq PUBLIC/STAFF/ADMIN, disposable synthetic documents/accounts; unauthorized source exclusion. `history/LIVE_GROQ_RAG_EVIDENCE.json`. |
| `node tools/browser_live_assistant.mjs` | COMPLETE AND VERIFIED:actual running website anonymous general education, explicit privacy consent, HTTP200, no document content sent. `history/LIVE_GENERAL_ASSISTANT_BROWSER_EVIDENCE.json`. |
| `tools/verify_active_library.py` | COMPLETE AND VERIFIED:active original corpus read-only; not a replacement for actual owner login or approved-original answer testing. `BANKWISE_ACTIVE_RAG_VERIFICATION.json`. |
| Read-only preservation/restore/runtime checks | COMPLETE AND VERIFIED: `history/STABILISATION_DATA_PRESERVATION.json`, `STABILISATION_RUNTIME_CHECK.json`. Education/search404 and no-token `/api/auth/me`401 verified through real proxy. |
| `git diff --check` | COMPLETE AND VERIFIED:no whitespace errors; Windows LF/CRLF conversion notices remain. |

Tests for deliberately withdrawn education/search were changed to assert404, not silently called passed learning features. Voice unit files were not deleted; the active frontend test command no longer advertises removed functionality. Provider unit tests remain distinct from actual real requests. Known dependency notices: Node experimental VM modules and TestClient/httpx deprecation; no unrelated package installation/upgrade was performed.

## 11. Remaining limitations and owner verification

- **PENDING:** owner visually confirm the restored earlier login composition against the intended reference; screenshots linked above. Actual owner/staff/customer credentials were not read/requested/reset. Rehearse those private logins locally.
- **BLOCKED:** independent review/publication of suitable originals before actual source-grounded bank-document demonstration. One current administrator uploaded the originals; do not bypass review or make all sources PUBLIC merely to populate answers.
- **PENDING:** verified bank-specific contact/history/product/fee content where currently unconfigured. Empty states remain honest; internal enquiry handling does not claim email delivery.
- **NOT IMPLEMENTED:** bulk multi-file editing/upload, external email delivery, true provider-stream cancellation, richer private follow-up context and website-grounded AI scope. No placeholder button claims these work.
- **IMPLEMENTED BUT NOT FULLY VERIFIED:** production-scale parsing/performance/security/accessibility, TLS deployment, OS/disk backup protection/recovery beyond the disposable restore. Local educational app only.
- If the owner's exact original freeze recurs outside the tested two-document workflow, collect its browser error/network trace and click sequence. Do not invent another root cause or change permissions to hide it.

## 12. Exact running commands

Use only the canonical project root. Current frontend http://127.0.0.1:5173 and backend http://127.0.0.1:8001 are healthy. Do not start duplicates while they are already running.

```powershell
cd C:\Users\micha\OneDrive\Desktop\Sub_applicatio_BankWise

# Terminal 1 (after stopping your previous BankWise backend in its own terminal):
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py

# Terminal 2:
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

Do not launch from `frontend/frontend/` or use historical Supabase/staging launchers. Existing private `.env.sqlite.local` was not modified; no secret is included in these reports, source archives or logs.

## 13. Exact changed source/test paths in this repair

Relative to the pre-task source hash inventory, not the much older Git commit. Complete evidence: `history/STABILISATION_SOURCE_BASELINE.json`, `STABILISATION_CHANGED_FILES.json`. No source path deleted.

- `backend/app/main.py`
- `backend/app/api/documents.py`
- `frontend/src/App.jsx`
- `frontend/src/components/KnowledgeLibrary.jsx`
- `frontend/src/components/LocalWorkspaces.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/Sidebar.jsx`
- `frontend/src/hooks/useResource.js`
- `frontend/src/pages/AiBankingChatPage.jsx`
- `frontend/src/pages/AuthPage.jsx`
- `frontend/src/pages/CustomerDashboard.jsx`
- `frontend/src/pages/PublicPages.jsx`
- `frontend/src/services/api.js`
- `tests/frontend_api.test.mjs`
- `tests/test_deadline_quality.py`
- `tests/test_document_stabilisation.py`
- `tests/test_publication_onboarding.py`
- `tools/browser_smoke.mjs`
- `frontend/package.json`

Current README and remaining-issues checkpoints were updated; this report supersedes the optional-feature readiness claims in earlier reports. Those historical documents/source files were retained. No active database reset, original PDF edit, source publication, environment edit, cloud database access, Git push or deployment occurred.

## Requested authentication motion and larger assistant follow-up

**COMPLETE AND VERIFIED:** restored restrained hover/press/focus feedback on Customer login, Staff login, Sign In, registration links and submit controls. Earlier archived sources used transition feedback; no continuous/purple/decorative animation was introduced. Reduced-motion disables movement.

Assistant now uses a wider page/message area, larger readable answer text, a taller conversation stream and a resizable three-line input. Enter sends, Shift+Enter adds a line; the existing1500-character bound and in-flight guard remain. No authentication/permission/backend/document data change occurred.

Changed: `Navbar.jsx`, `AuthPage.jsx`, `AiBankingChatPage.jsx`, `index.css`; browser harness selectors adapted for textarea in `tools/browser_smoke.mjs` and `tools/browser_live_assistant.mjs`.16 frontend tests, zero lint warnings/errors, production build (10.78s) and Chrome workflow passed. Browser log: `history/AUTH_MOTION_CHAT_SIZE_BROWSER.log`. Backend tests were not rerun for this frontend-only adjustment; the earlier99-test result remains separately scoped.
