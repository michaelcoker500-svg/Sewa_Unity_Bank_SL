# BankWise AI Answering and RAG Repair Report

Date: 15 December 2026

## Status summary

| Area | Status | Evidence |
|---|---|---|
| Retrieval relevance and source filtering | VERIFIED | Backend regression tests pass; read-only queries against the active SQLite library returned savings sections for savings questions, current-account sections for current-account questions, and no matches for an unrelated nonsense query. |
| Exact word/sentence instructions | VERIFIED FOR 2- AND 3-SENTENCE LIVE QUESTIONS | Real requests for the handbook summary returned exactly two and three sentences. A separate live exact 30-word/two-sentence request returned `invalid_response`; exact word-count remains unverified live. |
| Follow-up suggestions | VERIFIED LOCALLY | Suggestions are returned separately from `answer`, validated by the frontend client, and a Chrome smoke test submitted a suggestion through FastAPI. |
| Permission filtering | VERIFIED BY TESTS | The backend suite includes public-only retrieval, internal-document exclusion, role matrices, publication checks, and revocation checks. No document permissions or publication state were changed. |
| Live Groq generation | VERIFIED FOR A NORMAL PUBLIC QUESTION | A real request using retrieved PUBLIC excerpts returned a savings-account answer. The earlier restricted run returned `connection_error`, while the network-enabled verification succeeded. |
| Semantic/embedding retrieval | NOT IMPLEMENTED | Current retrieval uses SQLite FTS5 lexical search and relevance filters. There is no embedding/vector search. |

## Root cause

The previous failure came from several issues together. The full-text query used broad OR matching, which admitted chunks with incidental keyword overlap. A broad document-inventory branch could also treat an ordinary question mentioning approved documents as a request to list documents. Ranking and duplicate filtering were too weak, and the assistant passed whole retrieved chunks to the provider. When Groq was unavailable, the fallback could expose overly long excerpts. Conversation history was not the cause: the backend does not forward client history to Groq.

The frontend already displayed citations separately, but the answer path could contain long source passages. Follow-up questions were not consistently generated as a separate field.

## Changes made

### Retrieval and evidence

- `backend/app/documents/library.py`
  - `query_terms()` removes wording/count instructions and common non-topic terms.
  - Inventory selection now applies only to explicit requests to list approved documents.
  - `retrieve()` still filters published, ready, non-archived, non-deleted, non-KYC and retrieval-enabled records by the caller’s allowed classification before returning chunks. It now ranks heading overlap more strongly, applies topic mismatch and relevance thresholds, caps chunks per document, and removes near-duplicate chunks.
  - Savings questions reject unrelated current-account and cheque passages unless comparison is requested.
  - `relevant_extract()` returns at most two concise, relevant sentences, not concatenated full chunks; it excludes document-control and related-document material.
  - Source IDs, titles, sections, page references and version metadata remain attached for citation display.

- `backend/app/api/routes.py`
  - `/api/chat/ask` builds bounded, relevant extracts before considering Groq.
  - It rechecks current identity and source publication/permission state before an external call and again before returning citations.
  - When Groq is unavailable, the response is a clearly labelled relevant document extract, or an honest no-source response. It does not claim to be a generated answer.
  - Explicit inventory questions return permitted document titles only.
  - `followup_suggestions()` creates a separate `suggested_questions` field from topics present in the authorized evidence. Generic parser labels such as “Text document” are excluded.

### Answer generation

- `backend/app/ai/groq_service.py`
  - The general and evidence prompts now share the same concise, educational and non-invention safeguards. Evidence instructions explicitly restrict BankWise answers to authorized evidence and keep citations out of answer text.
  - `requested_constraints()` recognizes explicit word and sentence counts in forms such as “in 2 sentences,” “write three sentences,” “give me two sentences,” and “3-sentence response,” plus bullet counts.
  - `answer_word_count()` defines a consistent rule: Unicode words; apostrophe and hyphen compounds count as one.
  - `answer_sentence_count()` validates sentence totals.
  - `generate_answer()` validates the initial response and makes at most one controlled correction request. It rejects a second response that still violates the requested format, allowing the route to return the safe relevant-source fallback.

### Frontend

- `frontend/src/pages/AiBankingChatPage.jsx` displays the answer, citations and suggested questions separately. Clicking a suggestion submits it through the normal assistant flow. Suggestions are no longer mixed into the answer.
- `frontend/src/services/api.js` validates that `suggested_questions`, when present, is an array of strings.

## Verification performed

### Active SQLite retrieval, read-only

The following questions were run through the current retrieval code against the active local library. The check reported metadata only; it did not print source passages or change records.

- Savings summary with a 30-word/two-sentence instruction: 6 matches, prioritized to distinct savings product sections; no current-account or cheque section was selected.
- Highest savings interest rate: 6 matches in savings product and savings FAQ sections.
- Savings monthly fees: 4 matches across savings sections and the fees schedule.
- Current accounts: 4 matches, all in current-account sections.
- Unsupported nonsense query: 0 matches and no extract.

This verifies retrieval selection, not every underlying rate or fee. The live broad-overview answer is summarized below.

### Automated tests

- Backend: `python tools/run_tests.py` — **103 passed**. The suite uses disposable SQLite fixtures and mocked provider calls where noted. A Starlette/httpx deprecation warning remains; no test failed.
- Frontend: `npm test` — **20 passed, 0 failed**.
- Frontend lint: `npm run lint` — **passed**.
- Production build: `npm run build` — **passed**; Vite transformed 1,626 modules.
- Browser smoke: `node tools/browser_assistant_smoke.mjs` — **passed**. It started a disposable backend and preview server, seeded only a synthetic educational fixture in temporary SQLite, confirmed the answer extract and citation panel are separate, and submitted a clickable follow-up. Groq was explicitly disabled for this browser test.
- `git diff --check` — **passed**.

The exact 30-word/two-sentence check is against a mocked provider response and test evidence. It does not establish that the live model will always satisfy every requested count. In production, one correction attempt is made; if it still fails, the system falls back to a labelled source extract rather than presenting an invalid model answer as compliant.

## Provider and external-service status

The backend’s effective configuration reports Groq enabled, with a key and model configured; only boolean configuration status was inspected. No key or secret was displayed. An initial real request in the restricted execution environment returned sanitized code `connection_error`. A network-enabled request using only excerpts retrieved from published PUBLIC documents then succeeded and produced a savings-account answer. This verifies provider access from the network-enabled execution context, but does not establish that every running deployment has outbound Groq access.

## Security and data integrity

- No authentication, authorization, publication or document-access rules were loosened.
- No documents were published, edited, reprocessed or removed.
- The active SQLite check was read-only.
- The browser test used a temporary database and synthetic content, which was deleted at test completion.
- No Supabase or PostgreSQL service was contacted.
- No credentials were printed or sent to the frontend.

## Remaining limitations

1. Retrieval is lexical FTS5 with heading weighting and filters, not semantic or vector search. A semantically phrased question with little lexical overlap may still miss relevant evidence.
2. A normal live Groq question succeeded, but an exact 30-word/two-sentence live request returned `invalid_response`; exact-count behavior still needs a successful live verification.
3. The active-library checks verify which section metadata was selected but do not independently validate every product rate or fee in the extracted PDF text.
4. The safe fallback is an explicitly labelled source extract; it cannot guarantee an exact user-requested word or sentence count when no model response passes validation.
5. A Starlette/httpx deprecation warning should be addressed in dependency maintenance separately.

## Follow-up diagnostic: published documents not answering

A read-only check of the active library found five eligible published PUBLIC versions and one published ADMIN version. Anonymous retrieval returned only PUBLIC sources; the ADMIN version remained excluded.

Two retrieval defects were reproduced and corrected:

- The inventory detector matched `document` but not `documents`, so natural phrasing such as “Tell me about all the approved documents” fell through to topic search and returned no matches. It now recognizes both singular and plural forms, and explicit inventory requests can return all matching documents within the six-document inventory limit, subject to the caller’s access scope.
- Generic wording such as “options” and the bank name “BankWise” was counted as query topic terms. This caused the 0.66 overlap threshold to discard the savings question despite the intended subject terms being present. These context words are now removed before retrieval.
- Broad overview questions such as “Tell me about savings accounts” were limited to four chunks, which could omit product sections. Overview requests now retrieve up to six relevant chunks and prioritize distinct product codes to reduce duplicate-product selection.
- A question naming a handbook retrieved chunks about staff roles and related-document references instead of the handbook’s introduction. Named-document overview questions now prefer the matching titled document and its introduction/overview sections, while retaining the normal audience and publication filters.

After the corrections, the active-library check retrieved six savings product sections for broad summaries, six savings sections for a highest-interest-rate question, and four savings-related fee sections for a monthly-fees question. The explicit all-approved-documents query returns five PUBLIC documents to an anonymous visitor; the ADMIN-classified document remains excluded. This verifies retrieval and scope selection.

The live normal-question check retrieved six PUBLIC product sections, sent only concise excerpts from those sections, and received an answer naming the personal, everyday, joint, children’s, student and business savings products. The evidence prompt now explicitly asks for each distinct product in broad category overviews; a confirming live request returned all six named products.

For “Explain in 2 sentences about: Retail Banking Products and Services Handbook,” retrieval now returns the named handbook’s introduction and overview sections, not other documents’ staff-role or related-document sections. A real Groq request returned exactly two sentences. The corresponding three-sentence request also returned exactly three sentences. The separate exact 30-word/two-sentence request returned sanitized code `invalid_response`; exact word-count compliance remains unverified live. The frontend’s fallback continues to show a relevant, labelled source extract when Groq is unreachable.

The answer originally reported by the user has two sentence-ending periods and is therefore two sentences under the application’s counting rule. Its actual defect was relevance: it discussed staff ownership and related internal documents. The title-focused retrieval correction addresses that mismatch, while sentence-count parsing and post-generation validation now have both mocked regression coverage and successful live 2- and 3-sentence checks.

## Changed files

- `backend/app/ai/groq_service.py`
- `backend/app/api/routes.py`
- `backend/app/documents/library.py`
- `tests/test_sqlite_application.py` (natural-query, document-inventory, named handbook overview, source isolation and sentence-count regressions)
- `frontend/src/pages/AiBankingChatPage.jsx`
- `frontend/src/services/api.js`
- `tests/test_groq_service.py`
- `tests/test_sqlite_application.py`
- `tests/frontend_api.test.mjs`
- `tools/browser_assistant_smoke.mjs` (new, disposable Chrome smoke test)

No Git push was performed.
