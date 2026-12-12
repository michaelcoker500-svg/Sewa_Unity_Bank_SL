# BankWise AI

## Local development

### Frontend

```powershell
Set-Location frontend
npm install
npm run dev
```

### Backend

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend reads `DATABASE_URL` from `backend/.env` and connects to Supabase PostgreSQL using SSL. Do not put database credentials in frontend environment files.

FastAPI documentation: `http://127.0.0.1:8000/docs`

## Banking assistant and document storage status

The chat endpoint currently runs in **DEMO / knowledge unavailable** mode. It returns an unverified-information message with no citations rather than using canned banking answers.

The verified Supabase schema currently contains six internal draft document rows, no document versions, no document chunks, no embedding column or similarity-search function/index, and no files in the private `bank-documents` bucket. Real retrieval, PDF extraction, chunking, and embedding generation are therefore not available yet.

Staff PDF uploads are written to the existing private `bank-documents` bucket using the signed-in Supabase session. Supabase Storage Row Level Security limits access to staff and administrators. Uploading stores the object only; it does not register metadata, extract text, or index it for chat.

Run backend unit checks from the repository root:

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s ..\tests -p "test_*.py" -v
```
