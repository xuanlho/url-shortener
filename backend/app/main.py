from fastapi import FastAPI, Depends, Request
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.core.database import engine, get_db, Base
from app.core.config import get_settings
from app.api.routes import router as api_router
from app.services import shortener

# Create database tables
Base.metadata.create_all(bind=engine)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="A URL shortener with analytics tracking",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api")


@app.get("/")
def root():
    """Health check endpoint."""
    return {"status": "ok", "app": settings.app_name}


@app.get("/{short_code}")
def redirect_to_url(
    short_code: str,
    request: Request,
    db: Session = Depends(get_db)
):
    """Redirect short URL to original URL and track click."""
    url = shortener.get_url_by_code(db, short_code)
    if not url:
        return {"error": "URL not found"}

    # Record click with analytics
    shortener.record_click(
        db,
        url=url,
        referrer=request.headers.get("referer"),
        user_agent_string=request.headers.get("user-agent")
    )

    return RedirectResponse(url=url.original_url, status_code=307)
