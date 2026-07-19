from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "VoyageAI"
    DATABASE_URL: str = "sqlite+aiosqlite:///./voyageai.db"
    SECRET_KEY: str = "supersecretkey"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    @property
    def effective_api_key(self) -> str:
        """Returns the first available API key (Gemini takes priority)."""
        return self.GEMINI_API_KEY or self.OPENAI_API_KEY

    class Config:
        env_file = ".env"

settings = Settings()
