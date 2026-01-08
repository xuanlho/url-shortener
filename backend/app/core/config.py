from pydantic_settings import BaseSettings
from functools import lru_cache


import os

class Settings(BaseSettings):
    app_name: str = "URL Shortener"
    database_url: str = "sqlite:///./shortener.db"
    base_url: str = os.getenv("BASE_URL", "https://url-shortener-production-5e5f.up.railway.app")

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
