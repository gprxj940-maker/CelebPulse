from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger

from collectors.realtime_rank.merger import RealTimeRankCollector
from collectors.community.theqoo import TheQooCommunityCollector
from collectors.community.dcinside import DCInsideCommunityCollector
from collectors.community.efm import EFCommunityCollector
from collectors.nate_news import NateNewsCollector
from collectors.post_filter import filter_posts
from analyzers.sentiment import classify_category
from analyzers.trend_detector import TrendDetector
from notifications.telegram import TelegramNotifier
from database.supabase_client import get_supabase
from config.settings import settings
from utils.logger import logger


class CollectionScheduler:
    """통합 수집 스케줄러"""

    def __init__(self):
        self.scheduler = BackgroundScheduler()
        self.rank_collector = RealTimeRankCollector()
        self.theqoo = TheQooCommunityCollector()
        self.dcinside = DCInsideCommunityCollector()
        self.efm = EFCommunityCollector()
        self.news = NateNewsCollector()
        self.detector = TrendDetector()
        self.notifier = TelegramNotifier()

    def _collect_rankings(self):
        """실시간 검색순위 수집"""
        logger.info("=== 검색순위 수집 시작 ===")
        try:
            self.rank_collector.run_once()
        except Exception as e:
            logger.error(f"검색순위 수집 오류: {e}")
            self.notifier.notify_error(f"검색순위 수집 실패: {e}")

    def _collect_community(self):
        """커뮤니티 수집 (중복 제거)"""
        logger.info("=== 커뮤니티 수집 시작 ===")
        supabase = get_supabase()

        for collector in [self.theqoo, self.dcinside, self.efm]:
            try:
                posts = collector.safe_fetch()
                if posts:
                    # 필터링: 공지 제외, 게임/스포츠 제외 (이슈 제외)
                    before = len(posts)
                    posts = filter_posts(posts)
                    logger.info(f"[{collector.name}] 필터: {before}건 → {len(posts)}건")

                    if not posts:
                        continue

                    # 기존 URL 조회하여 중복 제거
                    urls = [p.get("url", "") for p in posts if p.get("url")]
                    existing = set()
                    if urls:
                        try:
                            resp = supabase.table("community_posts") \
                                .select("url") \
                                .in_("url", urls) \
                                .execute()
                            existing = {r["url"] for r in resp.data}
                        except Exception:
                            pass

                    new_posts = [p for p in posts if p.get("url") and p["url"] not in existing]

                    if not new_posts:
                        logger.info(f"[{collector.name}] 새 글 없음 (전체 중복)")
                        continue

                    # 새 글만 insert (카테고리 자동 분류)
                    saved = 0
                    for post in new_posts:
                        try:
                            post["category"] = classify_category(post.get("title", ""))
                            supabase.table("community_posts").insert(post).execute()
                            saved += 1
                        except Exception:
                            pass
                    logger.info(f"[{collector.name}] {saved}/{len(new_posts)}건 저장 (중복 {len(posts) - len(new_posts)}건 제외)")
            except Exception as e:
                logger.error(f"[{collector.name}] 수집 오류: {e}")

    def _collect_news(self):
        """뉴스 수집"""
        logger.info("=== 뉴스 수집 시작 ===")
        try:
            supabase = get_supabase()
            articles = self.news.safe_fetch()
            for article in articles:
                try:
                    supabase.table("articles").upsert(
                        article, on_conflict="url"
                    ).execute()
                except Exception:
                    pass
        except Exception as e:
            logger.error(f"뉴스 수집 오류: {e}")

    def _detect_and_notify(self):
        """급상승 감지 + 알림"""
        logger.info("=== 급상승 감지 시작 ===")
        try:
            issues = self.detector.detect()
            if issues:
                self.detector.save_issues(issues)
                self.notifier.notify_surge(issues)
                logger.info(f"급상승 {len(issues)}건 감지 & 알림 완료")
        except Exception as e:
            logger.error(f"급상승 감지 오류: {e}")

    def start(self):
        """스케줄러 시작"""
        # 검색순위: 매 1시간
        self.scheduler.add_job(
            self._collect_rankings,
            IntervalTrigger(seconds=settings.rank_interval),
            id="rankings",
            name="실시간 검색순위",
            max_instances=1,
        )

        # 커뮤니티: 매 30분
        self.scheduler.add_job(
            self._collect_community,
            IntervalTrigger(seconds=settings.community_interval),
            id="community",
            name="커뮤니티 수집",
            max_instances=1,
        )

        # 뉴스: 매 1시간
        self.scheduler.add_job(
            self._collect_news,
            IntervalTrigger(seconds=settings.news_interval),
            id="news",
            name="뉴스 수집",
            max_instances=1,
        )

        # 급상승 감지: 매 6시간
        self.scheduler.add_job(
            self._detect_and_notify,
            IntervalTrigger(seconds=settings.detection_interval),
            id="detection",
            name="급상승 감지",
            max_instances=1,
        )

        self.scheduler.start()
        logger.info("스케줄러 시작 완료")
        logger.info(f"  - 검색순위: {settings.rank_interval}초 간격")
        logger.info(f"  - 커뮤니티: {settings.community_interval}초 간격")
        logger.info(f"  - 뉴스: {settings.news_interval}초 간격")
        logger.info(f"  - 급상승: {settings.detection_interval}초 간격")

    def stop(self):
        """스케줄러 중지"""
        self.scheduler.shutdown()
        logger.info("스케줄러 중지")

    def run_all_now(self):
        """즉시 전체 수집 1회 실행"""
        logger.info("=== 전체 즉시 수집 시작 ===")
        self._collect_rankings()
        self._collect_community()
        self._collect_news()
        self._detect_and_notify()
        logger.info("=== 전체 즉시 수집 완료 ===")
