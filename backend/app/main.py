import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from starlette.responses import JSONResponse

from app.core.config import settings
from app.database.connection import engine
from app.api.routes import router as api_router


logger = logging.getLogger(__name__)
app = FastAPI(title=settings.app_name)
allowed_origins = [settings.frontend_origin]
if settings.frontend_origin == "http://localhost:5173":
    allowed_origins.append("http://127.0.0.1:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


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
            vector_enabled = connection.execute(
                text(
                    "SELECT EXISTS "
                    "(SELECT 1 FROM pg_extension WHERE extname = 'vector')"
                )
            ).scalar()
    except Exception as error:
        logger.warning("Database health check failed (%s)", type(error).__name__)
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "service": "healthy",
                "database": "disconnected",
                "pgvector": "unknown",
                "error": (
                    "Database health check failed. Verify the backend configuration "
                    "and Supabase availability."
                ),
            },
        )

    return JSONResponse(
        status_code=200 if vector_enabled else 503,
        content={
            "status": "healthy" if vector_enabled else "unhealthy",
            "service": "healthy",
            "database": "connected",
            "pgvector": "enabled" if vector_enabled else "disabled",
            **(
                {}
                if vector_enabled
                else {"error": "The PostgreSQL vector extension is not enabled."}
            ),
        },
    )
