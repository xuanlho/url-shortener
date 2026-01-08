from pydantic import BaseModel, HttpUrl
from datetime import datetime
from typing import Optional


class URLCreate(BaseModel):
    url: HttpUrl
    custom_code: Optional[str] = None


class URLResponse(BaseModel):
    id: int
    original_url: str
    short_code: str
    short_url: str
    created_at: datetime
    click_count: int

    class Config:
        from_attributes = True


class URLListResponse(BaseModel):
    urls: list[URLResponse]
    total: int


class AnalyticsResponse(BaseModel):
    short_code: str
    original_url: str
    created_at: str
    total_clicks: int
    browsers: dict[str, int]
    operating_systems: dict[str, int]
    devices: dict[str, int]
    referrers: dict[str, int]
    clicks_by_date: dict[str, int]


class MessageResponse(BaseModel):
    message: str
