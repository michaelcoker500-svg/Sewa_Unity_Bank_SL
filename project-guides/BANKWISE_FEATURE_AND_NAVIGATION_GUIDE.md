# BankWise: What Each Menu Feature Does

## A simple guide to where to click and how each feature helps

BankWise has two kinds of navigation: the public menu at the top of the website, and the administrator sidebar that appears after an administrator signs in. The current version is administrator-only. Visitors do not need an account to browse public pages or ask the public assistant. Customer and staff sign-in options are not active.

BankWise is an educational simulation. It does not accept real deposits, transfer real money, or make real lending decisions.

## 1. The public menu at the top

You can use these links without signing in.

### Home

Click **Home** or the BankWise name/logo to return to the main page. Use it as the starting point to find public information and open the assistant.

### About

Click **About** to read information about BankWise and its purpose. Some sections are managed by the administrator. If the page says approved information is waiting for publication, that section has not been published yet.

### Products

Click **Products** to browse product or service information that has been published by the administrator. Use the search box to find a product by name, or choose a category from the category list. Click **View product details** to open more information. Educational examples are not real bank offers.

### Fees

Click **Fees** to see fee information that has been published. If a fee is missing, do not assume that it is zero; the information may not have been published. This is public fee information, not the administrator editing page.

### FAQ

Click **FAQ** to read published answers to common questions. Use **Search FAQs** to look for a word or topic. Use **FAQ category** to narrow the list. If no answers appear, there may not be published FAQs yet.

### Contact

Click **Contact** to send an enquiry to the application administrator. Fill in your name, email, subject, category, and message, then click **Save enquiry**. The message is stored for administrator review. BankWise does not send an email, so the message on screen confirms it was saved, not emailed.

Do not enter passwords, account secrets, identity documents, or private banking information in this form.

### Public documents

Click **Public documents** to browse documents that have been approved and published for everyone. Use the search box, category menu, and sort menu to find a document. The page shows one document at a time:

- Click **Next** to see the next listed document.
- Click **Previous** to return to the previous one.
- Click **Ask about this document** to open the assistant with a question about that document.
- Click **View document** or **Download** only if those buttons are shown. The administrator controls original-file downloads separately from public assistant access.

If the page says no public documents are available, it means no document currently matches the published public list. The six original training PDFs are still in review and are not automatically public.

### Assistant

Click **Assistant** to ask a question in ordinary language. The assistant can answer from eligible published sources, or provide general banking education when that answer type is selected.

1. Find **Answer type** below the chat.
2. Choose **Approved documents** to ask about BankWise information. The answer should use only published sources you are allowed to see.
3. Choose **General banking education (Groq)** for a general educational explanation. It is not an official bank policy answer.
4. Type your question in the large question box.
5. Press **Enter** or submit the question. Use **Shift+Enter** to start a new line.
6. If the assistant shows **Show sources**, click it to see document titles, sections, and page references.
7. Click a suggested question below an answer to ask that related question.
8. Click **Copy** to copy an answer, **Retry question** if an error offers it, or **New Chat** to clear the current conversation view and start over.

The page reports how many published source versions are available. If none are available, ask an administrator to review and publish suitable public material. The assistant should say when it cannot find an approved answer; do not treat a missing answer as a bank rule.

The Groq consent checkbox appears where needed and is disabled if Groq is not configured. Never type passwords or personal account details into the assistant.

### Login

Click **Login** to sign in as an administrator. There is no public customer or staff registration in this version. If you are not an administrator, you should not expect to enter the admin workspace.

At the bottom of the site, the footer also links to **Privacy Policy** and **Terms and Conditions**. Read these to understand how this educational application handles information and what it is for. They are application notices, not a claim that the project has legal or regulatory approval.

If you are already signed in, open **Need help signing in?** to change your password using your current password and a new one. If you cannot sign in, a computer operator must use the project's password-reset command from the computer; BankWise does not send password-reset emails.

## 2. The administrator header and sidebar

After a successful administrator login, the header shows **admin workspace** and **Sign out**.

- Click **admin workspace** to go to the administrator area.
- Click **Sign out** when finished, especially on a shared computer.
- On a small screen, click the menu icon to open or close the sidebar.
- On a wide screen, click the sidebar collapse control to make the sidebar narrower. Click it again to expand it.
- Click **Public home** in the sidebar to return to the public website.
- The **Banking assistant / Launch Chat** panel at the bottom opens the assistant.

The sidebar links are protected by the backend. A hidden link is not the security control; FastAPI checks permission when an action is requested.

## 3. Administrator sidebar features

These menu items are for the signed-in administrator.

### Admin Dashboard

Click **Admin Dashboard** to see the administrator overview and local application counts. These are application records, not real customers, real balances, or real bank performance statistics.

### User Management

Click **User Management** to manage administrator accounts. Use the form to create another administrator, or use the account list to remove or restore sign-in access. New accounts receive administrator access; this is not a customer/staff account creator. Removing access does not erase linked history. The last active administrator cannot be removed.

Create an account only for someone who should have full administrator permissions. Never share passwords in chat or email.

### Document Management

Click **Document Management** to add or manage the document library.

- To add a document, choose a PDF, DOCX, or TXT file, enter its title, choose an audience, then click **Save private version**.
- New files are not published automatically. They remain private and require a separate review and publication action.
- To edit who may use a document, find the document and click **Edit access**. Change the audience only after checking what the document contains, then save. Changing the audience of a published item withdraws its publication and requires a fresh review.
- Use the document actions to inspect processing status, view extracted chunks, see history, reprocess, archive, or remove a library record where those actions are offered.
- Reprocessing rebuilds extracted text and chunks; it does not mean the document is approved. Fresh approval may be required.

The audience choices mean:

- **PUBLIC / visitors and everyone:** eligible for assistant answers to visitors and signed-in users after approval and publication.
- **ADMIN / administrators only:** limited to authorized administrators.
- **RESTRICTED / excluded from assistant:** not available to assistant retrieval for any role. Individual original-file access can be granted separately where supported.

Choose **PUBLIC** only if every visitor should be allowed to use the document in assistant answers. Original-file downloading is controlled separately. **ADMIN** and **RESTRICTED** material must not be made public. KYC material is excluded from ordinary assistant retrieval. Customer and staff roles are not active in the current administrator-only version.

### Document Approval

Click **Document Approval** to review documents that are awaiting a decision. Read the document and its audience classification before approving. Approval and publication are separate actions: approve the version first, then publish it only if it is ready for that audience. Do not publish the six training PDFs without an independent content review.

### Contact enquiries

Click **Contact enquiries** to review public messages. Use search, category, and status filters, then click **Open enquiry** to read one. You can update its status, assign a handler where available, and save an internal note or record a response that was delivered elsewhere. BankWise does not send email from this page.

### Public information

Click **Public information** to manage About sections, FAQs, announcements, and verified contact information. Click **Add information** to create an item, choose its kind and category, enter the title and approved text, and use **Preview plain text** to check it. Select **Publish on the public website** and click **Save content** when it is ready to be public. Use **Edit information** to change an existing entry and **Version history** to review prior saved versions.

Only enter information that has been verified. Do not make up rates, contact details, branch locations, awards, or banking requirements.

### AI question review

Click **AI question review** to inspect recorded assistant questions, source references, feedback, and unanswered questions. Click **Mark reviewed** after checking an item. This changes its review status; it does not create a new answer or publish a document. Treat question text as private operational information.

### Product Management

Click **Product Management** to manage the product catalog. Use **Add draft** to create a draft, fill in verified product details, and click **Save draft**. A draft is not public. Use the offered **Approve** and then **Publish** actions when the content has been checked. Use **Unpublish** to take a published item off the public site, or **Archive** when it should no longer be active. The history control shows saved revisions.

### Fee Schedule Admin

Click **Fee Schedule Admin** to open the same catalog workspace with the **fees** tab selected. Choose **Add draft**, enter only verified fee details and conditions, then save, approve, and publish using the separate buttons. Do not assume a blank or missing fee is zero. Unpublishing removes it from the public list; history remains available.

### Analytics & Reports

Click **Analytics & Reports** to see application activity counts from the local database. These are not official financial statements, real customer balances, or evidence of actual bank performance.

### Audit Logs

Click **Audit Logs** to review server-generated records of important actions. Use this to see who performed an action, what it affected, and when it occurred. These records are for review and are not ordinary editable content.

### Security Events

Click **Security Events** to review recorded security-related events. Use it to investigate account access and relevant events. It is separate from general audit history.

### System Settings

Click **System Settings** to view or edit the application label and display currency metadata. The current currency option is SLE. This page does not change real banking rates, product terms, or any external bank system.

## 4. Public information shortcuts inside the sidebar

Administrators also see a second sidebar group with shortcuts:

- **Public website** opens Home.
- **Products & Services** opens the public product page, not the editor.
- **Fees & Charges** opens the public fee page, not the fee editor.
- **Public assistant** opens the visitor assistant view.

Use the administrator menu items above to edit content. These shortcuts are for checking what visitors can see.

## 5. Important things to remember

- A saved draft is not published content.
- A document uploaded to the library is not automatically approved.
- Assistant access to document text and permission to download the original file are separate settings.
- Only approved, published sources in the right audience can support an answer.
- The six original training PDFs remain in review; they are not public assistant sources yet.
- Groq is optional and its API key belongs only on the backend.
- Do not enter or show passwords, API keys, private document contents, or real personal banking information.
- BankWise is an educational simulation, not a real banking service.
