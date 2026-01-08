from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import get_settings
from app.services import shortener
from app.api.schemas import (
    URLCreate,
    URLResponse,
    URLListResponse,
    AnalyticsResponse,
    MessageResponse
)

router = APIRouter()
settings = get_settings()


@router.post("/shorten", response_model=URLResponse)
def create_short_url(url_data: URLCreate, db: Session = Depends(get_db)):
    """Create a shortened URL."""
    try:
        url = shortener.create_short_url(
            db,
            original_url=str(url_data.url),
            custom_code=url_data.custom_code
        )
        return URLResponse(
            id=url.id,
            original_url=url.original_url,
            short_code=url.short_code,
            short_url=f"{settings.base_url}/{url.short_code}",
            created_at=url.created_at,
            click_count=url.click_count
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/urls", response_model=URLListResponse)
def list_urls(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """List all shortened URLs."""
    urls = shortener.get_all_urls(db, skip=skip, limit=limit)
    return URLListResponse(
        urls=[
            URLResponse(
                id=url.id,
                original_url=url.original_url,
                short_code=url.short_code,
                short_url=f"{settings.base_url}/{url.short_code}",
                created_at=url.created_at,
                click_count=url.click_count
            )
            for url in urls
        ],
        total=len(urls)
    )


@router.get("/analytics/{short_code}", response_model=AnalyticsResponse)
def get_analytics(short_code: str, db: Session = Depends(get_db)):
    """Get analytics for a shortened URL."""
    analytics = shortener.get_url_analytics(db, short_code)
    if not analytics:
        raise HTTPException(status_code=404, detail="URL not found")
    return analytics


@router.delete("/urls/{short_code}", response_model=MessageResponse)
def delete_url(short_code: str, db: Session = Depends(get_db)):
    """Delete a shortened URL."""
    success = shortener.delete_url(db, short_code)
    if not success:
        raise HTTPException(status_code=404, detail="URL not found")
    return MessageResponse(message="URL deleted successfully")
