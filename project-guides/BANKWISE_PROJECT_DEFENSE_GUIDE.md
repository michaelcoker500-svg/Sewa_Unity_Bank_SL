# BankWise Project Defense Guide

## Simple English presentation notes for your group

This guide explains what to say, what to show, and what is still unfinished. Replace the group and presenter placeholders with your own details. Do not claim a feature is live unless you have checked it on the computer you will use for the defense.

## 1. Problem statement

People often need to visit a bank or search through many documents to find basic information about banking products, fees, account opening, and procedures. Staff also need a consistent way to manage the information that the public is allowed to see.

BankWise is an educational website that brings approved information together and lets a visitor ask questions in ordinary language. The assistant should answer from approved published documents when evidence is available, show where that information came from, and say when the approved material does not answer the question.

**Short version to say:**

> People need a simple way to find reliable banking information. BankWise puts approved information on one website and lets visitors ask questions about it.

## 2. Project overview

BankWise is a public information website and a banking education simulation. Visitors can browse the available public pages and use the public assistant without creating an account. An administrator signs in to manage website information and the document library.

The current version is administrator-only. Customer and staff registration and sign-in are not active. The project does not move real money, hold deposits, approve real loans, or use real customer banking records.

**Who it is for:**

- Visitors who want clear information from material the administrator has approved for public use.
- The administrator who maintains the public information and controls document review and publication.
- Students and project reviewers who want to see how a web application can connect document search with an AI model.

**Short version to say:**

> Visitors can read public information and ask the assistant questions. The administrator manages content and documents. It is a learning project, not a real banking service.

## 3. AI integration

### What AI means in this project

The assistant uses two different ideas:

1. **Document search:** It looks through approved text stored in the local database and chooses passages related to the question.
2. **Language model:** When the Groq service is enabled, the backend can send the question and permitted passages to a Groq language model to write a clear answer.

The Groq key belongs on the backend only. The browser must never receive it. If Groq is unavailable, document mode can show a relevant source extract instead of pretending that an AI answer was generated.

### What RAG means

RAG means Retrieval-Augmented Generation. In simple terms, the application first retrieves useful text from documents, then gives that text to the language model as evidence for an answer. This is different from asking the model to answer from memory alone.

BankWise splits long documents into smaller **chunks**. Each chunk can keep its document, version, section, and page reference. The assistant searches those chunks with SQLite FTS5 full-text search and BM25 ranking. BM25 ranks text by how well its words match the question. The current search is lexical: it matches words and related word forms. It does not use vector embeddings.

The assistant applies access and publication filters before using text. Visitors should only receive material explicitly approved and published as PUBLIC. Unpublished, ADMIN, RESTRICTED, and KYC material must not be used for a public answer. The interface shows citations separately from the answer.

### The six original training PDFs

The six original PDFs were imported and indexed in the local library. The project records 278 pages and 1,598 chunks. They remain in review and are not available to public retrieval. Do not publish them just to make the demonstration produce an answer. An authorized administrator must review each document and choose its audience before it can be published.

### Honest answers and limits

If no permitted published source matches, the assistant should say that it cannot find an answer in the approved information. It should not invent a bank fee, interest rate, product rule, or policy. This reduces risk, but AI output still needs checking against the cited source.

**Short version to say:**

> The assistant searches approved document sections first. If Groq is enabled, it uses those allowed sections to write a natural answer and displays citations separately. If the documents do not answer the question, it should say so. The six training PDFs are still under review, so they are not public sources yet.

## 4. System architecture

### Simple system diagram

```text
Visitor or administrator
          |
          v
React website built with Vite and Tailwind CSS
          |
          | same-origin /api requests and secure cookies
          v
FastAPI backend
   |          |             |
   v          v             v
SQLite     Private files   Optional Groq API
users,     original docs   backend only
content,   and uploads
sessions,
chunks,
search index
```

### What each part does

- **React** displays the pages, forms, administrator workspace, and assistant conversation.
- **Vite** runs the frontend during development and creates the production frontend build.
- **Tailwind CSS** provides the interface styling.
- **FastAPI** receives API requests, validates input, checks permissions, manages sessions, reads and writes application data, and calls Groq when enabled.
- **SQLite** stores application records, document metadata, document chunks, and the full-text search index.
- **Private local file storage** keeps original uploaded documents outside the public frontend directory. Downloads pass through backend authorization.
- **Groq** is an optional external language-model provider. Its key stays on the backend. The backend should send only the text permitted for the current user and request.

### Login and security

Only administrators can sign in in the current project version. FastAPI checks the login and keeps an opaque session in an HttpOnly cookie. The browser does not store the password or a privileged API key. The backend checks the session and role for protected actions; hiding a button in the frontend is not treated as security.

The development site uses a local Vite proxy so browser requests go to the same site origin. The active application runtime is React, FastAPI, SQLite, and private local files. Supabase and PostgreSQL are not used by the active runtime.

## 5. Live demonstration plan

Before the defense, start the backend and frontend and confirm the home page loads. Check that the database is connected and that the assistant has at least one approved, published source if you plan to demonstrate document-based answering.

### Suggested four-minute demo

1. **Show the homepage.** Explain that visitors can browse public pages without an account.
2. **Open a public information page.** Show the products, fees, FAQ, or public documents page only if it contains information currently published in your installation.
3. **Ask a question with an approved source.** Use a question whose answer you already checked in the source document. Show the answer and the separate citation title/page.
4. **Ask a question that the source does not answer.** Show that the assistant says it cannot find approved information instead of inventing a bank rule.
5. **Sign in as administrator.** If you have verified your login, show the document or public-content management page. Do not publish or edit real documents during the demonstration unless that action is part of your plan.
6. **Explain review status.** The six original training PDFs are still in review. They are not public assistant sources until independently reviewed and approved for that audience.

If no published source is available, do not pretend retrieval worked. Demonstrate the honest no-source message and explain that the approved-source workflow is implemented but this local content has not been published.

### Local start commands on Windows

Open two PowerShell terminals in the project directory.

```powershell
# Terminal 1: FastAPI backend
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

```powershell
# Terminal 2: React/Vite frontend
npm --prefix frontend run dev
```

Open `http://127.0.0.1:5173`. Use the same host name throughout the demo. Do not put a Groq key in the frontend or show a private environment file.

## 6. Technical explanation and workflows

### Asking a document question

1. The user types a question in the React assistant.
2. React sends it to the FastAPI chat endpoint.
3. FastAPI identifies the visitor or verifies the administrator session.
4. The retrieval code filters out drafts, retired items, archived items, KYC documents, and classifications the caller cannot read.
5. SQLite FTS5/BM25 ranks matching chunks.
6. The backend builds short evidence passages and source references.
7. If Groq is enabled and allowed for that source, the backend requests an answer. Otherwise it uses the safe local extract or an honest no-source message.
8. The response contains the answer, citations, and suggested follow-up questions as separate fields.
9. Follow-up suggestions are shown only when a check finds usable evidence for them in the same authorized source set.

### Uploading and publishing a document

1. An administrator uploads a supported PDF, DOCX, or UTF-8 text file.
2. The backend stores the original file privately and records document metadata.
3. The parser extracts text and page or paragraph references where available.
4. The chunking step divides text into searchable sections and updates the SQLite search index.
5. The document remains private and in review until an administrator makes a deliberate audience and approval decision.
6. Publication status and audience are checked again during retrieval and download.

PDF page references are supported by the PDF parser. DOCX extraction keeps headings and paragraph references; it does not invent physical page numbers. Scanned PDF OCR and vector embeddings are not implemented.

## 7. Challenges and solutions

| Challenge | What the project does |
|---|---|
| Banking information needs controlled visibility | Documents have audience classifications and publication status; the backend filters before retrieval and download. |
| A long PDF is difficult to search as one block | Text is split into chunks with document and page/section metadata. |
| A heading can match even when it contains no answer | Retrieval focuses on substantive text, including the document's purpose or relevant section. |
| A model may add details not in the source | Document answers are constrained by retrieved evidence; absent evidence produces an honest response. |
| A public assistant must not expose internal material | Access filtering happens in FastAPI/database queries before text is sent to the model. |
| Cloud dependencies complicated local setup | The active runtime uses SQLite and private local files instead of Supabase/PostgreSQL. |
| Sign-in must be protected across restarts | Opaque server-checked sessions and restart invalidation are tested locally. |

The local implementation is not the same as a public deployment. The deployment template has not been built or tested with Docker, and the app is not ready for public release.

## 8. Future improvements

Prioritize these items before or after a deployment decision:

1. Add and test administrator multi-factor authentication, including account recovery.
2. Move the active database, original documents, and backups out of the OneDrive project folder to protected host storage. Verify access permissions and test a restore.
3. Choose a host and domain, configure HTTPS, and validate cookies, CORS, login, and downloads on that host.
4. Run a current Python and JavaScript dependency vulnerability review, pin container images, and get an independent security review.
5. Run end-to-end browser tests on the final host with the restored database.
6. Consider OCR for scanned PDFs and semantic/vector retrieval only if tests show lexical search is not enough.
7. Improve monitoring and backup recovery procedures without logging passwords, session cookies, API keys, or private document text.

## Suggested closing statement

> BankWise combines a public information website, a secure administrator workspace, local document search, and an optional AI language model. Its main goal is to help people find approved banking information in simple language while keeping unpublished material private. It is an educational simulation, not a real bank. The main next steps are administrator MFA, protected deployment storage, and testing on a real HTTPS host.

## Questions the panel may ask

**Does BankWise make real transfers or loans?**

No. It is an educational simulation and does not move real money, accept deposits, or make real lending decisions.

**Can the AI answer from any document?**

No. Only documents that are processed, approved, published, and permitted for the caller's access level can be used. The six original training PDFs remain in review and are not available to public retrieval.

**What happens if the AI provider is unavailable?**

The backend does not invent a successful AI answer. Document mode can show a source extract, or explain that no approved source is available. General AI education requires the provider to be configured and the user to consent to sending the question.

**Does BankWise use embeddings?**

No. The current retrieval uses SQLite FTS5 full-text search and BM25 ranking. Embeddings and vector search are possible future improvements, not current features.

**Where is the database?**

In the local development setup, SQLite stores the application data. Uploaded originals are kept in private local storage. A deployment template uses persistent container volumes, but it has not been deployed or validated on a production host.

**What is the biggest remaining security task?**

Before public deployment, add administrator MFA, move private data and backups to protected host storage, and complete HTTPS and independent security checks.

## Presenter checklist

- [ ] Add group name, course, and presenter names to your opening slide or notes.
- [ ] Start backend and frontend before the panel arrives.
- [ ] Check `/api/health` shows the database is connected.
- [ ] Confirm which public documents are currently published; do not assume the six training PDFs are public.
- [ ] Prepare one answerable question and check its source page in advance.
- [ ] Prepare one unanswerable question to demonstrate honest behavior.
- [ ] Use only the administrator account you are authorized to use.
- [ ] Do not show passwords, secret keys, private environment files, or private document contents.
- [ ] Explain clearly that the deployment template is not a live deployment and the project is not a real banking service.
