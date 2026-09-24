from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://clientflow:clientflow@localhost:5432/clientflow"
    app_origin: str = "http://localhost:3000"
    secure_cookies: bool = False
    demo_enabled: bool = True
    session_hours: int = 24
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini"


@lru_cache
def get_settings() -> Settings:
    return Settings()
