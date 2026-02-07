from pathlib import Path
from pydantic_settings import BaseSettings


def default_home() -> Path:
    env_path = Path.home() / "Pictures" / "LocalAIApp"
    return Path(env_path)


class Settings(BaseSettings):
    api_prefix: str = ""
    host: str = "127.0.0.1"
    port: int = 11434
    local_home: Path = default_home()
    outputs_dirname: str = "outputs"
    models_dirname: str = "models"
    allow_origins: list[str] = ["*"]

    class Config:
        env_prefix = "LOCALAI_"
        env_file = ".env"

    @property
    def models_path(self) -> Path:
        return Path(self.local_home) / self.models_dirname

    @property
    def outputs_path(self) -> Path:
        return Path(self.local_home) / self.outputs_dirname


settings = Settings()
settings.local_home.mkdir(parents=True, exist_ok=True)
settings.models_path.mkdir(parents=True, exist_ok=True)
settings.outputs_path.mkdir(parents=True, exist_ok=True)
