# BankWise voice AI implementation report

13 December 2026. **COMPLETE / VERIFIED for implemented browser controls and typed assistant workflows; NOT TESTED for physical audio hardware. Advanced conversational intelligence remains PARTIAL.** Existing UI, native sessions, backend-only Groq, SQLite and source review policies preserved.

## Architecture inspected

`frontend/src/pages/AiBankingChatPage.jsx`, `services/api.js`, `ChatHistoryPage.jsx`; backend `api/routes.py`, `ai/groq_service.py`, `ai/questions.py`, document retrieval/citation filtering, native security/ownership helpers and existing conversation/feedback endpoints. Current typed assistant already supported real Groq, authorized FTS evidence, independent document review, safe errors/timeouts and saved owner conversations. It did not have working voice controls. Client history remains untrusted and is not forwarded as provider authority.

## Implemented controls

| Item | Status and behavior |
|---|---|
| Voice input | COMPLETE / software VERIFIED. Optional browser SpeechRecognition/webkitSpeechRecognition with explicit first-visit disclosure/consent. Mic starts only on user click, shows starting/listening, Stop and Cancel, editable transcription before sending. No auto-submit. Sending while listening is disabled. Cancel rejects late results and restores pre-recording text; leaving page aborts recognition. |
| Microphone errors | VERIFIED with mocked browser APIs: denied permission, unavailable service/microphone/network/no speech, unsupported-browser typing fallback. No BankWise audio recording storage or upload endpoint. Real permission/device/recognition accuracy NOT TESTED. |
| Spoken answers | COMPLETE / software VERIFIED: Listen, local English voice only, pause/resume/stop and playing state. Auto-play off by default, user may enable. Written response remains. Remote/non-local voices are rejected, unavailable voice explains fallback. Leaving page cancels playback. Actual audible output NOT TESTED. |
| Chat actions | COMPLETE / VERIFIED: typed send, retry, New Chat, copy, feedback, owner history link, rename/delete/list pagination, stop-waiting and request deadline. Feedback works through existing owner/receipt checks, not fake state-only buttons. |
| Duplicate / timeout / error protection | VERIFIED: in-flight UI guard, input length1500, provider20s timeout, browser30s deadline, safe provider codes, manual retries; attempt quota includes failures and signed-in users. Stop waiting aborts client fetch, not provider generation; server may still finish and save a response. |
| Repeated approvals | VERIFIED: backend operator configures/enables Groq once. No administrator approves individual questions. Existing explicit conversational data-sharing choice remains selected across questions, not a per-question modal. This privacy choice is retained for external document excerpts. |
| Knowledge sources | VERIFIED: general education separately labelled; approved published PUBLIC/CUSTOMER/STAFF/ADMIN sources filtered before retrieval/provider and revalidated; RESTRICTED/unpublished/KYC excluded. PUBLIC includes visitors. Original-file exposure is a separate administrator choice. Website content is searchable, but a new website-grounded AI scope is PENDING, not falsely advertised. |
| Relevant follow-up context | PENDING beyond current bounded conversation storage/client history. Prior messages remain local under the existing privacy promise; no unsafe blanket history forwarding was introduced. Ask explicit standalone follow-up questions for the deadline demonstration. |

Implementation files: `frontend/src/services/speech.js`, `components/AssistantVoice.jsx`, `hooks/useSpokenAnswers.js`, existing chat/client/history pages; backend attempt accounting in `ai/questions.py`, existing workspace rename/pagination, feedback remains existing API. No new speech dependency/provider/API key was added. Browser capability is detected at runtime.

## Privacy and compatibility

Browser recognition may use the browser vendor's external service, even though BankWise does not save recordings. Disclosure is shown BEFORE activation; microphone access only follows explicit user choice. Do not speak passwords/account/KYC details. For response playback only voices flagged `localService` and English are used; lack of a suitable local voice is an honest unavailable state. Microphone access normally needs localhost or HTTPS, OS/browser permission and a working recognition service.

References checked: [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) explains limited support and possible server-based recognition; [MDN SpeechSynthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis) documents playback/cancel/pause/resume. No claim of offline speech or universal browser support is made.

Backend loads only private `backend/.env.sqlite.local` through Pydantic Settings; key remains backend-only. Active configuration presence/enabled status verified without printing values. Operator configuration is not editable by ordinary users. No original environment file was changed.

## Tests

| Verification actually run | Final status / result | Evidence |
|---|---|---|
| Offline backend `tools/run_tests.py` | VERIFIED: 96 tests passed in 92.808s. Disposable SQLite, outbound network disabled, mocked provider failure/security cases. | `history/DEADLINE_BACKEND_TESTS.log` |
| Frontend `npm --prefix frontend test` | VERIFIED: 20 tests passed, 0 failed. Includes real API-client contract tests and mocked browser speech API unit tests. | `history/DEADLINE_FRONTEND_TESTS.log` |
| Runtime lint | VERIFIED: zero warnings/errors from `oxlint src`. Historical nested project copies are not lint targets. | `history/DEADLINE_LINT.log` |
| Production build | VERIFIED: 1,635 modules, 8.35s; JS440.17kB/CSS87.23kB before gzip. | `history/DEADLINE_BUILD.log` |
| Chrome smoke | VERIFIED: real Chrome, isolated FastAPI/Vite/SQLite; 20+ portal routes, customer/staff/admin flows, contact/CMS/catalog/document lifecycle, education quiz/save, public search, notifications, mobile widths and keyboard controls, no unhandled browser exceptions. Speech APIs mocked only inside this fixture. | `history/DEADLINE_CHROME_TESTS.log` |
| Real Groq source synthesis | VERIFIED: actual provider calls with independently approved disposable PUBLIC, STAFF and ADMIN text documents; actual title/page citations and unauthorized-source exclusion. No original PDF published or sent. | `history/LIVE_GROQ_RAG_EVIDENCE.json`; command `tools/verify_live_rag.py --live` |
| Running website general AI | VERIFIED: actual 5173 ->8001 ->Groq anonymous Chrome request, explicit consent, HTTP200 and answer displayed. No document content sent. | `history/LIVE_GENERAL_ASSISTANT_BROWSER_EVIDENCE.json`, `history/AI_ASSISTANT_LIVE_PUBLIC.png` |
| Active original library | VERIFIED read-only: 6 originals, 278 pages, 1,598 chunks; original/private copy hashes, extracted text, page offsets, FTS and citation metadata. All still review/unpublished. | `BANKWISE_ACTIVE_RAG_VERIFICATION.json`; `tools/verify_active_library.py` |
| Active database / migration backup | VERIFIED: current schema3, both integrity checks ok, zero FK violations; backup schema2 as expected. Backup exists, is ignored and outside frontend. | `history/DEADLINE_DATABASE_ARCHITECTURE_CHECK.json` |
| Backup ACLs | VERIFIED limited check: directory and pre-v3 backup have zero Allow rules for Everyone, Authenticated Users or builtin Users; inherited ACLs. No encryption/OS hardening certification claimed. | `history/DEADLINE_BACKUP_ACL_CHECK.json` |
| Actual physical microphone, audio transcription service and audible playback | NOT TESTED: require owner testing with hardware/browser permission and an installed local English voice. Automated tests prove controls/state handling, not audible sound or recognition quality. | Manual checklist below |
| Owner accounts/password login | NOT TESTED this stage; owner passwords were not requested or reset. Role workflows use synthetic disposable accounts. | Active presence verified separately |

## Exact manual voice rehearsal

1. Use the running website at http://127.0.0.1:5173/chat in Chrome. Typing is always available.
2. Open Voice input settings/privacy and allow browser recognition for this visit. Click Speak question and allow the browser's microphone prompt. Speak a general question, such as what interest means.
3. Stop recording, correct the transcript, then choose Send. Confirm no request happened before Send. Repeat with Cancel; confirm prior typed text returns.
4. Deny microphone permission and verify a clear error with working typing. Re-enable privately in browser site settings if required.
5. Select General banking education and allow Groq for the conversation; submit and confirm a real answer. Do not enter real account information.
6. Choose Listen to answer, pause/resume/stop. Auto-play should initially be off. If the OS has no local English voice, accept the documented unavailable message; do not describe it as successful audio playback.
7. Leave the page; confirm recognition/playback stops. Repeat on the intended demonstration device and mobile browser.

## Deferred / blocked

**NOT TESTED:** actual microphone/audio, accent/transcription quality, Safari/Firefox/mobile speech behavior, assistive-technology certification. **PENDING after deadline:** server-trusted contextual follow-ups with revised privacy consent; website-grounded chat; true streaming/provider abort; resuming stored conversations in composer; message pagination. **BLOCKED independently:** actual six-original document answers until separate review/publication; none was modified or published for these tests. This report does not label the entire advanced-intelligence prompt complete.
