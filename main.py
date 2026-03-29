"""
CelebPulse FINAL - 메인 실행 (로컬 PC용)

실행: python main.py
"""
import sys
import time
import signal

# 프로젝트 루트를 path에 추가
sys.path.insert(0, ".")

from config.settings import settings
from collectors.scheduler import CollectionScheduler
from utils.logger import logger


def main():
    logger.info("=" * 50)
    logger.info("  CelebPulse FINAL 시작")
    logger.info("=" * 50)

    # 설정 확인
    if not settings.has_supabase():
        logger.error(
            "Supabase 설정이 없습니다!\n"
            ".env 파일에 SUPABASE_URL, SUPABASE_KEY를 입력해주세요.\n"
            "SETUP-GUIDE.md를 참고하세요."
        )
        sys.exit(1)

    logger.info(f"Supabase: 연결됨")
    logger.info(f"네이버 API: {'활성' if settings.has_naver_api() else '비활성 (스킵)'}")
    logger.info(f"Telegram: {'활성' if settings.has_telegram() else '비활성'}")

    # 스케줄러 시작
    scheduler = CollectionScheduler()

    # Ctrl+C로 종료
    def shutdown(signum, frame):
        logger.info("\n종료 신호 수신... 스케줄러 정리 중")
        scheduler.stop()
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    # 첫 수집 즉시 실행
    logger.info("첫 수집을 즉시 실행합니다...")
    scheduler.run_all_now()

    # 스케줄러 시작 (반복 수집)
    scheduler.start()

    logger.info("\n수집이 백그라운드에서 진행됩니다.")
    logger.info("종료하려면 Ctrl+C를 누르세요.\n")

    # 메인 스레드 유지
    try:
        while True:
            time.sleep(60)
    except (KeyboardInterrupt, SystemExit):
        scheduler.stop()
        logger.info("CelebPulse 종료")


if __name__ == "__main__":
    main()
