# BankWise remaining actions after active import

## Working live Groq checkpoint: 13 December 2026

**COMPLETE / VERIFIED:** the private backend configuration now loads and real Groq completion, approved disposable-source RAG and actual website general-education answer display have succeeded. Select General banking education (Groq), consent and ask a concept question at http://127.0.0.1:5173/chat . See [live verification report](BANKWISE_GROQ_LIVE_VERIFICATION_REPORT.md).

The earlier key was rejected, then the owner privately replaced it with a working key. Current tests: 77 backend, 12 frontend, lint zero, build and Chrome regression passed. The key entry was removed from the example. Existing BankWise backend was verified and reloaded; frontend retained. **BLOCKED separately:** approved answers from the six actual PDFs, which remain RESTRICTED/review/unpublished. No publication, role or password changes occurred. Earlier missing-key statements below are historical.


## Assistant repair checkpoint: 13 December 2026

See [AI assistant repair report](BANKWISE_AI_ASSISTANT_REPAIR_REPORT.md). **COMPLETE AND VERIFIED:** 69 backend tests, 11 frontend tests, lint/build, Chrome chat form/error/retry/New Chat, independently approved fixture title/page citations, and actual active library verification (6 / 278 / 1,598). The running backend/proxy now expose safe source availability and a specific no-approved-sources response.

**BLOCKED:** all six active originals remain RESTRICTED/review and zero are published. All were uploaded by the sole existing administrator; independent review is required. No publication/reader grant/password/environment change was made. Groq remains disabled without an active key; no real provider request was attempted. Full answers from the actual six originals are not yet verified. Earlier test counts below are historical.


## Latest user-testing continuation: 13 December 2026

**COMPLETE / VERIFIED:** actual active SQLite contains one preserved owner administrator plus the newly created synthetic staff and customer. Staff/customer real API login, session restoration, role restrictions, private-draft exclusion, honest no-source RAG response and logout passed. Owner administrator password was not requested/reset. **PENDING:** choose usable staff/customer passwords privately using the account report; generated verification credentials were discarded.

**VERIFIED:** all six originals still exist exactly once in the active library: 278 pages and 1,598 indexed chunks; hashes, extracted content/page offsets, admin preview, citation metadata and draft boundaries passed again after account creation. **PENDING:** approved answers from the original six until independent review/publication; no document published. **BLOCKED / NOT TESTED:** live Groq (backend key absent, feature disabled).

**COMPLETE:** added FAQ category persistence and public/admin search/category controls. Verified with API regression tests and Chrome. Original homepage/design/navigation retained. No environment file changed during this continuation; four protected originals hash-match the audit baseline.

See [final implementation report](BANKWISE_FINAL_IMPLEMENTATION_REPORT.md) and [secure account/login sheet](BANKWISE_ACCOUNT_SETUP_REPORT.md) for current evidence and exact setup commands. Earlier counts and statements about there being no active staff/customer accounts below are historical and superseded by this checkpoint. Owner-admin actual browser login remains NOT TESTED; all-role Chrome sessions used disposable fixtures.


Date: 13 December 2026. The active six-source import is complete and verified. This does not authorize automatic publication or prove live external-model behavior.

| Area | Status | Exact remaining action or evidence |
|---|---|---|
| Active six-document import | COMPLETE | Six actual originals are registered in the configured SQLite library: 278 pages, 1,598 indexed chunks. No duplicates/overwrites, original hashes preserved. |
| Active storage and private boundaries | VERIFIED | Read-only active verifier checked text, page offsets, private copies, FTS rows, citation IDs, admin preview/public exclusion and zero draft answers in all scope probes. |
| Backend/frontend corrections | COMPLETE | Previously corrected backend semantics pass; customer resource-loading lint warning resolved. Final production build and lint pass with zero warnings/errors. |
| Full test/browser workflow | VERIFIED | 63 backend tests, 9 frontend tests and Chrome passed after import. Includes customer form save/refresh, sessions, all roles, ownership, review/publication and public/internal fixture boundaries. |
| Review/publication of originals | PENDING | All six remain RESTRICTED/review with no reviewer and zero publication. An independent authorized administrator must review every source and audience; uploader cannot approve/publish their own upload. |
| Approved answers from the active six originals | PENDING | After explicit review/publication, ask source-supported and unanswered questions and verify resulting citations. Draft exclusion is correct, not a failed integration. No automatic publication was performed to manufacture an answer test. |
| Active real-account browser sessions | NOT TESTED | The owner's password was not requested. Sign in locally using the administrator already created. Customer/staff role sessions passed in isolated test fixtures; none was invented in the active database. |
| Live Groq | BLOCKED | Active `BANKWISE_GROQ_API_KEY` absent and `BANKWISE_GROQ_CHAT_ENABLED` false. Configure only `backend/.env.sqlite.local` privately if desired; optionally set `BANKWISE_GROQ_MODEL`. No key goes to React/Git/chat. |
| Real external-model request/accuracy | NOT TESTED | Provider unit/endpoint checks are mocked. No live request was attempted or claimed successful. |
| Environment audit/cleanup | COMPLETE | Four safe templates updated, two unused credential-free staging examples archived/removed. Four original credential-bearing files preserved and Git-ignored. No further original-file removal was attempted. |
| Public bank information | PENDING | Owner-approved FAQ/contact/about/public-source choices are still needed where no verified published information exists. No bank facts, addresses, reviews or awards were invented. |
| Production deployment/security | NOT TESTED | Local educational app only. TLS/secure-cookie deployment, disk ACL/encryption certification, resource-isolated ingestion, production recovery and exhaustive accessibility still need separate validation. |
| OCR/legacy DOC/permanent erasure | PENDING | Not implemented. PDFs without text are explicit; DOCX has paragraph references rather than invented pages; logical removal retains originals privately for audit retention. |

## Use the running application

The documented launchers were started and verified. Open **http://127.0.0.1:5173**. The native backend is at **http://127.0.0.1:8001**; `/api/health` and the frontend proxy both report SQLite connected. No unrelated process was stopped.

Use the administrator account you already created. **Do not recreate it or reset its password.** Open the internal document library and inspect the six imported PDFs/chunks. Arrange a separate authorized reviewer if you want publication, then explicitly choose allowed scopes/readers. Do not make training material PUBLIC merely to populate anonymous answers, and do not bypass uploader/reviewer separation.

Read-only repeat verification:

```powershell
.\backend\.venv\Scripts\python.exe tools/verify_active_library.py
```

Usual startup commands for a later restart (do not run duplicate copies on occupied ports):

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
npm --prefix frontend run dev
```

The environment cleanup did not change authentication, schema, database contents or originals. The active import was a separate explicitly authorized operation, with a private SQLite backup and unchanged user count. No real-money operation, live provider call or remote database connection occurred.
