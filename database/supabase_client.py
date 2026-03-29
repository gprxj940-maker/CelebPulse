from supabase import create_client, Client
from config.settings import settings
from utils.logger import logger

_client: Client | None = None


def get_supabase() -> Client:
    """Supabase 클라이언트 싱글톤"""
    global _client
    if _client is None:
        if not settings.has_supabase():
            raise RuntimeError(
                "SUPABASE_URL, SUPABASE_KEY가 .env에 설정되지 않았습니다.\n"
                "SETUP-GUIDE.md를 참고하여 Supabase 설정을 완료해주세요."
            )
        _client = create_client(settings.supabase_url, settings.supabase_key)
        logger.info("Supabase 연결 성공")
    return _client
