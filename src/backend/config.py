from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parent
EXAMPLES_DIR = ROOT / "examples"
FRONTEND_DIST = ROOT / "src" / "frontend" / "dist"
SESSIONS_DIR = ROOT / "sessions"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ROUNDS_", env_file=".env", extra="ignore")

    llm_base_url: str = "http://127.0.0.1:11434/v1"
    llm_api_key: str = "ollama"
    llm_model: str = "llama3.2"
    host: str = "127.0.0.1"
    port: int = 8787
    use_mock: bool = False
    max_rounds: int = 3
    temperature: float = 0.4


settings = Settings()
SESSIONS_DIR.mkdir(parents=True, exist_ok=True)