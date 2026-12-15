# BankWise team setup

## Run a fresh clone on Windows

Install Python 3.11 or newer and Node.js 20 or newer. Then, from the repository root, create the local environments and install the locked dependencies:

```powershell
py -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

Open two PowerShell terminals in the repository root. Start the API in the first:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/run_local.py
```

Start Vite in the second:

```powershell
npm --prefix frontend run dev
```

Open `http://127.0.0.1:5173`. The local SQLite database and private documents initialize under `backend/data/` when the app first runs. These are deliberately ignored by Git.

On an empty database, create a local administrator once:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/manage.py create-admin
```

Use the hidden prompts. Each developer's local administrator is separate.

## Groq configuration

The assistant can run without Groq, but it cannot generate model-written answers. Document retrieval can still return the matching source text after sources are approved and published.

For a developer's own local backend, put these settings in the ignored file `backend/.env.sqlite.local`:

```dotenv
BANKWISE_GROQ_CHAT_ENABLED=true
BANKWISE_GROQ_API_KEY=your-key-from-the-provider
BANKWISE_GROQ_MODEL=openai/gpt-oss-20b
```

Never commit that file or put the key in React/Vite configuration. The key is entered once per local environment and remains there across pulls. A clone does not inherit another person's ignored local file.

For a team that should not configure a key on every laptop, deploy one shared FastAPI backend and configure the key once in that host's secret settings. Point the team frontend at that service through an approved deployment configuration. Do not solve this by committing a shared key; anyone who can clone the repository could copy and misuse it.

## What a clone does not contain

The SQLite database, administrator accounts, imported PDFs and local document files are not shipped in Git. A new clone therefore starts with an empty local library and its own administrator. Transfer training PDFs only through an approved private channel, then upload, classify, approve and publish them through Document Management. Do not copy the working database or account passwords into the repository.

## Run checks

```powershell
.\backend\.venv\Scripts\python.exe tools/run_tests.py
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```
