from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import settings
from app.database.connection import engine


app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def homepage():
    return {
        "name": settings.app_name,
        "message": "BankWise AI API is running.",
    }


@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
            pgvector_status = connection.execute(
                text(
                    "SELECT EXISTS "
                    "(SELECT 1 FROM pg_extension WHERE extname = 'vector')"
                )
            ).scalar()
        return {
            "status": "healthy",
            "database": "connected",
            "pgvector": "enabled" if pgvector_status else "not enabled",
        }
    except Exception as error:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "detail": str(error),
        }
