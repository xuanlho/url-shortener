import string
import random
from sqlalchemy.orm import Session
from app.models.url import URL, Click
from user_agents import parse as parse_ua


def generate_short_code(length: int = 6) -> str:
    """Generate a random short code."""
    chars = string.ascii_letters + string.digits
    return ''.join(random.choices(chars, k=length))


def create_short_url(db: Session, original_url: str, custom_code: str = None) -> URL:
    """Create a shortened URL."""
    # Use custom code or generate one
    if custom_code:
        short_code = custom_code
        # Check if custom code already exists
        existing = db.query(URL).filter(URL.short_code == short_code).first()
        if existing:
            raise ValueError(f"Short code '{short_code}' already exists")
    else:
        # Generate unique short code
        while True:
            short_code = generate_short_code()
            existing = db.query(URL).filter(URL.short_code == short_code).first()
            if not existing:
                break

    # Create URL record
    url = URL(original_url=original_url, short_code=short_code)
    db.add(url)
    db.commit()
    db.refresh(url)
    return url


def get_url_by_code(db: Session, short_code: str) -> URL | None:
    """Get URL by short code."""
    return db.query(URL).filter(URL.short_code == short_code).first()


def get_all_urls(db: Session, skip: int = 0, limit: int = 100) -> list[URL]:
    """Get all URLs with pagination."""
    return db.query(URL).order_by(URL.created_at.desc()).offset(skip).limit(limit).all()


def delete_url(db: Session, short_code: str) -> bool:
    """Delete a URL by short code."""
    url = get_url_by_code(db, short_code)
    if url:
        db.delete(url)
        db.commit()
        return True
    return False


def record_click(
    db: Session,
    url: URL,
    referrer: str = None,
    user_agent_string: str = None
) -> Click:
    """Record a click on a URL with analytics."""
    browser = None
    os = None
    device = None

    # Parse user agent
    if user_agent_string:
        ua = parse_ua(user_agent_string)
        browser = ua.browser.family
        os = ua.os.family
        if ua.is_mobile:
            device = "mobile"
        elif ua.is_tablet:
            device = "tablet"
        else:
            device = "desktop"

    click = Click(
        url_id=url.id,
        referrer=referrer,
        user_agent=user_agent_string,
        browser=browser,
        os=os,
        device=device
    )
    db.add(click)
    db.commit()
    db.refresh(click)
    return click


def get_url_analytics(db: Session, short_code: str) -> dict:
    """Get analytics for a URL."""
    url = get_url_by_code(db, short_code)
    if not url:
        return None

    clicks = url.clicks

    # Aggregate analytics
    total_clicks = len(clicks)

    # Browser breakdown
    browsers = {}
    for click in clicks:
        b = click.browser or "Unknown"
        browsers[b] = browsers.get(b, 0) + 1

    # OS breakdown
    operating_systems = {}
    for click in clicks:
        o = click.os or "Unknown"
        operating_systems[o] = operating_systems.get(o, 0) + 1

    # Device breakdown
    devices = {}
    for click in clicks:
        d = click.device or "Unknown"
        devices[d] = devices.get(d, 0) + 1

    # Referrer breakdown
    referrers = {}
    for click in clicks:
        r = click.referrer or "Direct"
        referrers[r] = referrers.get(r, 0) + 1

    # Clicks over time (by date)
    clicks_by_date = {}
    for click in clicks:
        date_str = click.clicked_at.strftime("%Y-%m-%d")
        clicks_by_date[date_str] = clicks_by_date.get(date_str, 0) + 1

    return {
        "short_code": short_code,
        "original_url": url.original_url,
        "created_at": url.created_at.isoformat(),
        "total_clicks": total_clicks,
        "browsers": browsers,
        "operating_systems": operating_systems,
        "devices": devices,
        "referrers": referrers,
        "clicks_by_date": clicks_by_date
    }
