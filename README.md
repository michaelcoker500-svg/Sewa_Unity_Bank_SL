# BankWise AI

## Stage 1

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

### Backend

```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### PostgreSQL

Docker must be installed and running:

```powershell
docker compose up -d postgres
docker compose ps
```

FastAPI documentation: `http://localhost:8000/docs`
