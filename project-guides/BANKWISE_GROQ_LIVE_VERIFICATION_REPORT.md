# BankWise working Groq assistant: live verification

Date: 13 December 2026. **Groq connection and live general-education website workflow: COMPLETE / VERIFIED.** Answers from the six unpublished originals remain separately BLOCKED by independent publication review, not by Groq configuration.

## Completed configuration

- Verified the existing Pydantic Settings convention in `backend/app/core/config.py`: only `backend/.env.sqlite.local`, prefix `BANKWISE_`, process environment taking precedence.
- With explicit owner authorization, moved the misplaced `BANKWISE_GROQ_API_KEY` entry into the ignored private file and enabled `BANKWISE_GROQ_CHAT_ENABLED`. Cleared the key entry from `backend/sqlite.env.example`. Existing database/document paths and protected original credential files were preserved.
- The initially moved credential reached Groq but was rejected. The owner then supplied an updated key privately. That update passed a real completion with the existing model configuration (`openai/gpt-oss-20b`). No secret value was displayed, copied into a report/archive, or put into frontend code during this task. Final presence-only checks confirmed the active key is absent from built frontend assets and the example key entry is empty.
- Restarted only the recorded, freshly verified BankWise backend launcher/process tree to load the private configuration and updated key. Existing Vite on port 5173 remained running. No unrelated process was terminated.
- The earlier exposed credential should remain revoked. Successful authentication proves current usability, not the history or revocation status of every older copy. Never commit private environment files or put credentials back in examples.

## How to use the assistant now

Open **http://127.0.0.1:5173/chat** and refresh if an older page is open.

1. Choose **General banking education (Groq)** in Answer type.
2. Tick the consent checkbox allowing Groq to receive your current question.
3. Ask, for example, **What is compound interest?**

This mode returns genuine provider-generated educational explanations without pretending to quote bank policy or internal documents. It does not require publication of the six training PDFs. It sends only the current question; document text and previous conversation messages stay local. Include necessary context in each question. Do not enter account, KYC or other private information.

Choose **Approved documents** when you want institution-specific information grounded in permitted published sources. This preserves the original RAG workflow and access controls. General education is explicit; it is not a silent fallback from a failed document search.

## Runtime changes

- `backend/app/api/routes.py`: added validated `answer_scope` (`documents` default, or `general`), required explicit provider consent for general mode, retained source authorization, and consolidated sanitized external-provider errors. General mode does not invoke document retrieval and does not forward client history. Institution/account-specific requests matching the server guard are directed to approved sources/account workspaces instead of fabricating an authoritative answer. Provider failures return errors, never fake successful answers.
- `backend/app/ai/groq_service.py`: strengthened the existing general-education prompt: no official bank claims, private account access, invented citations/rates/policies or financial decisions. Existing SDK, timeout, bounded input/output and cleanup retained.
- `frontend/src/services/api.js`: forwards explicit answer_scope to the existing `/api/chat/ask` route.
- `frontend/src/pages/AiBankingChatPage.jsx`: added the answer-type control, educational label, consent guidance and relevant example questions. Existing loading/error/retry/New Chat/citations and design preserved.
- `frontend/src/pages/PublicPages.jsx`: privacy wording now explicitly describes general education versus approved-public-document synthesis.
- `tests/test_sqlite_application.py`, `tests/frontend_api.test.mjs`: added consent, mode contract, private-context exclusion, institution-specific refusal and provider-failure tests.
- `tools/verify_live_rag.py`: opt-in real provider test through the actual assistant route using disposable SQLite/files and an independently approved synthetic PUBLIC source. No active originals/accounts modified.
- `tools/browser_live_assistant.mjs`: actual running-site anonymous Chrome test with explicit consent and real provider answer. Saves a screenshot and sanitized evidence; manages only its own temporary browser process/profile.

Existing setup/diagnostic tools remain available: `backend/tools/configure_groq.py` and `backend/tools/verify_groq.py`. No new environment filename, package installation, schema migration, cloud database, account promotion or password reset was introduced.

## Evidence and tests actually run

| Check | Status | Result and scope |
|---|---|---|
| Real direct Groq completion with replacement key | VERIFIED | `backend/tools/verify_groq.py --live`: configuration present/enabled, request attempted, connection PASS, model completion PASS. Real external request, not mocked. |
| Real Groq through approved-document assistant route | VERIFIED | `tools/verify_live_rag.py --live`: actual FastAPI public route returned `groq_documents`, nonempty real provider answer and citations with the actual test document title/version/page 1. Disposable synthetic source approved by a different test administrator. |
| Actual running website to Groq | VERIFIED | `node tools/browser_live_assistant.mjs`: Chrome -> current Vite -> current FastAPI -> real Groq, HTTP 200, general answer displayed with no document citations. Screenshot visually inspected: a correct compound-interest explanation and explicit educational label. |
| Backend suite | VERIFIED | 77 passed, 0 failed/errors, 65.430 seconds; isolated SQLite/API/parsers and mocked provider. Log: `history/GENERAL_ASSISTANT_BACKEND_TESTS.log`. |
| Frontend suite | VERIFIED | 12 passed, 0 failed; mocked fetch contracts. |
| Frontend lint | VERIFIED | Exit 0, zero warnings/errors. |
| Production build | VERIFIED | Vite 7.3.8, 8.61 seconds. |
| Existing Chrome regression workflow | VERIFIED | `node tools/browser_smoke.mjs` passed: all roles in disposable fixtures, upload/independent publication, public/customer title/page citations, error/retry/New Chat, FAQ controls, mobile/desktop and existing portal workflows. |
| Actual active six-source verification after live testing | VERIFIED | 6 PDFs, 278 pages, 1,598 indexed chunks; original/private-copy hashes, stored text/page offsets, FTS, citation metadata and draft boundaries passed. All remain RESTRICTED/review/ready. |
| Existing-account password logins this task | NOT TESTED | Owner/admin/staff/customer passwords were not requested or reset; fixture sessions are distinct from actual owner logins. Anonymous live use was tested. |
| Active-six approved answers | BLOCKED | None has independent approval/publication. Do not infer these answers were tested from the successful disposable live RAG test. |

The initial sandboxed provider attempt failed with a connection error; the authorized request outside the network sandbox reached Groq and exposed the initial authentication failure. Only the subsequent replacement-key completion was counted as successful. The first new live-browser harness invocation had a selector-escaping error; it was corrected and the final real-browser test passed. No application success was inferred from these failed attempts. Starlette/httpx and Node experimental-VM notices remain documented.

## Evidence artifacts

- `history/LIVE_GROQ_RAG_EVIDENCE.json`: actual provider through disposable assistant/RAG route.
- `history/LIVE_GENERAL_ASSISTANT_BROWSER_EVIDENCE.json`: actual running-site HTTP 200 and answer display.
- `history/AI_ASSISTANT_LIVE_PUBLIC.png`: screenshot of the genuine general answer, no credentials/private sources.
- `BANKWISE_ACTIVE_RAG_VERIFICATION.json`: active original-library checks, separate from provider tests.

The status endpoint describes configuration and source availability; it does not perform a live health probe on each GET or maintain persistent provider verification history. The real completion/route/browser evidence above establishes the current successful connection.

## Remaining boundaries

The six originals remain internal and unpublished. Their uploader cannot approve their own versions. A different authorized administrator must independently review intended audiences and explicitly approve/publish suitable versions. Non-admin access to RESTRICTED published sources additionally needs explicit reader grants. Public users need separately approved PUBLIC information. No approval or reader grant was performed on your behalf.

General model explanations can be inaccurate and must not be treated as official rates, bank policy, financial advice or lending decisions. The server guard and prompt reduce unsupported institution-specific answers; they are not an exhaustive natural-language classifier or a guarantee of model factual accuracy. Approved-document mode remains the path for verified institutional source information.

Normal anonymous test questions and audit entries were recorded by the actual application during the live browser test. No simulated funds were changed, no original document/account/role/password/schema was modified, and no private document was sent externally. SQLite/private local storage/authentication remain the architecture.

## Startup and key maintenance

Both services are running now. Do not start duplicates on occupied ports.

Backend, for a later start from the project root:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

Frontend, in a separate terminal:

```powershell
npm --prefix frontend run dev
```

Future private key replacement:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/configure_groq.py
```

After an intentional key/configuration change, restart only your verified backend in its own terminal; settings load at startup. A repeat real provider check is available with:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/verify_groq.py --live
```

Final preservation evidence: the original staging backend and both original frontend environment files match the prior audit hashes. `backend/.env` differs from that older audit during owner configuration activity; the agent did not edit or revert it and does not claim all four original files are byte-identical. No credential value or file hash is reproduced here.
