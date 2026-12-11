from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
VALID_APP_ENVS = {"development", "staging", "production"}


class Settings(BaseSettings):
    """Application settings loaded from environment variables and `backend/.env`."""

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )

    # --- App -----------------------------------------------------------------
    APP_NAME: str = "Self-Demo API"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"  # development | staging | production
    CORS_ORIGINS: str = "http://localhost:5174"  # comma separated

    # --- PostgreSQL (Supabase) -----------------------------------------------
    POSTGRES_HOST: str = ""
    POSTGRES_PORT: int = 5432
    POSTGRES_DATABASE: str = ""
    POSTGRES_USER: str = ""
    POSTGRES_PASSWORD: str = ""
    POSTGRES_SSL_MODE: str = "require"  # disable | prefer | require | verify-ca | verify-full
    DB_POOL_MIN_SIZE: int = Field(default=2, ge=0)
    DB_POOL_MAX_SIZE: int = Field(default=10, ge=1)
    DB_COMMAND_TIMEOUT: float = Field(default=30.0, gt=0)
    # Set to 0 when connecting through the Supabase transaction pooler (port 6543).
    DB_STATEMENT_CACHE_SIZE: int = Field(default=100, ge=0)

    # --- JWT -----------------------------------------------------------------
    JWT_SECRET: str = Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=15, gt=0)
    JWT_REFRESH_TOKEN_EXPIRE_MINUTES: int = Field(default=10080, gt=0)  # 7 days

    # --- Security / OTP / Verification ---------------------------------------
    PASSWORD_MIN_LENGTH: int = Field(default=8, ge=8)
    PASSWORD_MAX_LENGTH: int = Field(default=20, le=72)  # bcrypt limit is 72 bytes
    OTP_EXPIRY_MINUTES: int = Field(default=10, gt=0)
    VERIFICATION_TOKEN_EXPIRY_HOURS: int = Field(default=24, gt=0)

    # --- Email (placeholders, provider not wired yet) ------------------------
    EMAIL_SENDER: str = ""
    BREVO_API_KEY: str = ""

    @field_validator("APP_ENV")
    @classmethod
    def _validate_app_env(cls, value: str) -> str:
        normalised = value.strip().lower()
        if normalised not in VALID_APP_ENVS:
            raise ValueError(f"APP_ENV must be one of {sorted(VALID_APP_ENVS)}")
        return normalised

    @model_validator(mode="after")
    def _validate_pool_sizes(self) -> "Settings":
        if self.DB_POOL_MIN_SIZE > self.DB_POOL_MAX_SIZE:
            raise ValueError("DB_POOL_MIN_SIZE cannot be greater than DB_POOL_MAX_SIZE")
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
