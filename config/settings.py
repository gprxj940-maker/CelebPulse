import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel

# .env 파일 로드
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _get_secret(key: str, default: str = "") -> str:
    """os.getenv → st.secrets 순서로 시크릿 조회"""
    val = os.getenv(key, "")
    if val:
        return val
    try:
        import streamlit as st
        return st.secrets.get(key, default)
    except Exception:
        return default


class Settings(BaseModel):
    # Supabase
    supabase_url: str = _get_secret("SUPABASE_URL")
    supabase_key: str = _get_secret("SUPABASE_KEY")

    # Naver Data Lab API
    naver_client_id: str = os.getenv("NAVER_CLIENT_ID", "")
    naver_client_secret: str = os.getenv("NAVER_CLIENT_SECRET", "")

    # Telegram
    telegram_bot_token: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    telegram_chat_id: str = os.getenv("TELEGRAM_CHAT_ID", "")

    # 수집 간격 (초)
    rank_interval: int = int(os.getenv("RANK_INTERVAL", "3600"))       # 1시간
    community_interval: int = int(os.getenv("COMMUNITY_INTERVAL", "1800"))  # 30분
    news_interval: int = int(os.getenv("NEWS_INTERVAL", "3600"))       # 1시간
    detection_interval: int = int(os.getenv("DETECTION_INTERVAL", "21600"))  # 6시간

    # 로깅
    log_level: str = os.getenv("LOG_LEVEL", "INFO")
    log_file: str = os.getenv("LOG_FILE", str(BASE_DIR / "logs" / "celeb_pulse.log"))

    def has_supabase(self) -> bool:
        return bool(self.supabase_url and self.supabase_key)

    def has_naver_api(self) -> bool:
        return bool(self.naver_client_id and self.naver_client_secret)

    def has_telegram(self) -> bool:
        return bool(self.telegram_bot_token and self.telegram_chat_id)


settings = Settings()
