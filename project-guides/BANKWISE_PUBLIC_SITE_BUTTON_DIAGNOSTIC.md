# BankWise public site and administrator controls: verification

**Checked:** 15 December 2026

## Findings and correction

The active SQLite library was inspected read-only. It contains six non-deleted documents:

| Document | Audience | State | Processing | Chunks |
|---|---|---|---|---:|
| SUB-FEE-004 Banking Fees, Charges and Commissions Schedule | PUBLIC | review | ready | 215 |
| SUB-LOAN-002 Personal Loan Policy and Procedures | PUBLIC | published | ready | 245 |
| SUB-LOAN-003 SME and Commercial Banking Loan Policy | PUBLIC | review | ready | 251 |
| SUB-LOAN-006 Loan Repayment, Default and Recovery Policy | ADMIN | review | ready | 296 |
| SUB-OPS-005 Customer Account Opening and KYC Procedures Manual | PUBLIC | review | ready | 345 |
| SUB-PROD-001 Retail Banking Products and Services Handbook | PUBLIC | published | ready | 246 |

This confirms why a document may not appear on Public Documents: the public list filters for **PUBLIC + approved/published** versions. Only the two already-published PUBLIC records currently qualify. The fee schedule and two other PUBLIC records are still in `review`, so their available action is **Approve**, not **Publish**. The ADMIN document is not for visitors; changing it to PUBLIC requires saving that audience change and then fresh approval and publication.

To publish a PUBLIC document: open **Document Approval**, check that processing says `ready`, click **Approve**, wait for the refreshed status to become `approved`, then click **Publish**. Publication makes the approved knowledge available to the public assistant and Public Documents. It does not necessarily allow downloading the original PDF; that is a separate download permission. The document endpoint enforces the same state checks and rejects publish unless the version is approved, ready, not archived, and not RESTRICTED.

I updated `frontend/src/pages/PublicPages.jsx` so Public Documents displays **one document per page**. Next and Previous move between individual document entries; they are disabled only at the beginning or end of the list. The view shows the current range, resets when sort/search/category changes, and safely clamps the page if the result count shrinks. This matches the requested “next file” behavior.

No document was approved, published, edited, or otherwise changed during this verification.

## About and fee administration

- **Fee Schedule Admin** (`/admin/fees`) opens the fee tab of Products and Fees. An administrator can add a draft, enter verified fee details (text, fixed amount, percentage or conditional charge, dates and description), edit it, review its history, approve it, and publish/unpublish/archive it. Only explicitly published records appear on public Fees. Use owner-verified values; do not infer a fee from a document title or example.
- **Public information** (`/admin/content`) manages About sections, FAQs, announcements and contact information as plain text. Select an About preset such as “Our Purpose,” provide the approved text, check **Publish on the public website**, then **Save content**. The public About page reads published records. Preview is local-only until saved; version history displays prior saved revisions.

## Sidebar guide

The source currently defines customer and staff navigation arrays, but the present application is in administrator-only mode: customer/staff registration and login routes are redirected or disabled, and staff routes redirect to Login. For the active administrator sidebar:

| Sidebar entry | What it does / how to use it |
|---|---|
| Public home | Opens the public homepage. |
| Document Management | Upload a PDF/DOCX/TXT, set its initial audience, edit metadata/access, inspect chunks, review audit history, reprocess, archive, or remove an archived record from retrieval. New uploads are not automatically published. |
| Contact enquiries | View and filter messages submitted on Contact. Update status and record an internal note or a response that was delivered separately. The app does not send email. |
| Public information | Manage About text, FAQs, announcements and contact details; save drafts or explicitly publish. |
| AI question review | Review logged questions, feedback, citation references and unanswered questions. |
| Admin Dashboard | View local application counts and shortcuts. These are software/database metrics, not bank performance figures. |
| User Management | Create administrator accounts and remove/restore sign-in access. Removing access retains linked historical records. |
| Document Approval | Review ready documents; approve, reject, publish, unpublish or archive. Approval and publication are separate actions. |
| Product Management | Draft/edit product information, approve and publish/unpublish/archive it. Use only approved source material. |
| Fee Schedule Admin | Draft/edit, approve and publish fee entries; public visibility follows publication status. |
| Analytics & Reports | View stored application activity metrics; no real banking activity is represented. |
| Audit Logs | Read server-recorded administrator/application actions. |
| Security Events | Review recorded security events. |
| System Settings | Edit local display metadata/settings; this is not a Supabase or cloud control panel. |
| Public website / Products & Services / Fees & Charges / Public assistant | Shortcuts to the corresponding visitor-facing pages. |
| Banking assistant / Launch Chat | Opens the assistant. It can cite only approved published sources permitted to the current audience; it should report missing sources rather than inventing bank terms. |

The header also links to Home, About, Products, Fees, FAQ, Contact, Public Documents and Assistant. Login is administrator-only in the current routes. The customer/staff sidebar arrays remain in source, but those portals are not available in this current admin-only configuration.

## Test evidence

- **Backend offline suite:** `python tools/run_tests.py` — **99 tests passed** in 87.248 seconds. Includes document review/publication, public retrieval filtering, download authorization, audience-change reapproval, fee publication, About publication, and admin-only route/account behavior. Uses disposable SQLite and mocked/offline provider behavior; it is not a live Groq or external-service test.
- **Frontend API tests:** `npm test` — **18 passed, 0 failed**.
- **Frontend lint:** `npm run lint` — passed with no warnings after the pagination correction.
- **Production build:** `npm run build` — passed.
- **Live browser click-through:** **Not run.** No BankWise process was listening on the usual ports when checked. The existing `tools/browser_smoke.mjs` contains obsolete customer-registration and staff-login expectations, so it is not valid evidence for the current admin-only configuration. Consequently, this is not a claim that every visible browser button was individually exercised.
- **Current deployment/runtime:** no server process was stopped or started; no live Groq request was made.

## Remaining browser checks

After starting the documented local app, verify in a browser with the administrator account:

1. Document Approval: select a `PUBLIC` `review`/`ready` item, approve it, then publish it; confirm it appears in Public Documents and assistant citations. Do not publish the ADMIN-classified item unless the owner authorizes a PUBLIC audience change and review.
2. Public Documents: verify “Showing 1–2 of 2”; Next/Previous should be disabled. With 11+ published records in a disposable test database, verify both page transitions and filter/sort resets.
3. Fee Schedule Admin: save a synthetic draft, approve, publish, verify on Fees, then unpublish; use a disposable database and clearly synthetic values.
4. Public information: edit and publish a synthetic About section/FAQ, verify on the public page, then withdraw it.
5. Contact enquiries: submit a synthetic public enquiry; review and add an internal note in administration. Confirm no email is claimed as sent.
6. Check all sidebar links against their matching page, access denial, empty/loading/error state, and responsive layout.

## Files changed in this verification

- `frontend/src/pages/PublicPages.jsx` — one-document pagination, range feedback, filter reset and safe effective-page calculation.
- `BANKWISE_PUBLIC_SITE_BUTTON_DIAGNOSTIC.md` — this evidence and usage guide.

No database statements, document status changes, account changes, or external Supabase operations were performed.
