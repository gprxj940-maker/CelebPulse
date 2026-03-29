from datetime import datetime, timedelta
from typing import Dict, Optional
from database.supabase_client import get_supabase
from utils.logger import logger


class MentionTracker:
    """키워드 언급률 추적"""

    PERIODS = {
        "1h": timedelta(hours=1),
        "6h": timedelta(hours=6),
        "24h": timedelta(days=1),
        "7d": timedelta(days=7),
    }

    def calculate_mention_rate(
        self, keyword: str, time_period: str = "24h"
    ) -> Optional[Dict]:
        """
        키워드 언급률 계산

        Returns:
            {
                "keyword": "아이유",
                "mention_rate": 15.5,
                "total_articles": 1000,
                "mention_count": 155,
                "sources": {"nate": 45, "theqoo": 60, ...},
                "trend": "up",
            }
        """
        try:
            supabase = get_supabase()
            delta = self.PERIODS.get(time_period, timedelta(days=1))
            since = (datetime.now() - delta).isoformat()

            # 전체 기사 수
            total_resp = (
                supabase.table("articles")
                .select("id", count="exact")
                .gte("collected_at", since)
                .execute()
            )
            total = total_resp.count or 0

            # 키워드 포함 기사 수
            mention_resp = (
                supabase.table("articles")
                .select("id, source", count="exact")
                .gte("collected_at", since)
                .ilike("title", f"%{keyword}%")
                .execute()
            )
            mention_count = mention_resp.count or 0

            # 소스별 집계
            sources = {}
            if mention_resp.data:
                for row in mention_resp.data:
                    src = row.get("source", "unknown")
                    sources[src] = sources.get(src, 0) + 1

            # 커뮤니티도 포함
            comm_resp = (
                supabase.table("community_posts")
                .select("id, platform", count="exact")
                .gte("collected_at", since)
                .ilike("title", f"%{keyword}%")
                .execute()
            )
            comm_count = comm_resp.count or 0
            if comm_resp.data:
                for row in comm_resp.data:
                    plat = row.get("platform", "unknown")
                    sources[plat] = sources.get(plat, 0) + 1

            total_all = total + (comm_resp.count or 0)
            mention_all = mention_count + comm_count
            rate = round(mention_all / total_all * 100, 2) if total_all > 0 else 0

            return {
                "keyword": keyword,
                "mention_rate": rate,
                "total_articles": total_all,
                "mention_count": mention_all,
                "sources": sources,
                "trend": "stable",
                "time_period": time_period,
            }

        except Exception as e:
            logger.error(f"언급률 계산 실패: {e}")
            return None

    def save_mention(self, data: Dict) -> bool:
        """언급률 결과를 DB에 저장"""
        try:
            supabase = get_supabase()
            supabase.table("keyword_mentions").insert({
                "keyword": data["keyword"],
                "mention_rate": data["mention_rate"],
                "total_articles": data["total_articles"],
                "mention_count": data["mention_count"],
                "sources": data["sources"],
                "trend": data["trend"],
                "time_period": data["time_period"],
            }).execute()
            return True
        except Exception as e:
            logger.error(f"언급률 저장 실패: {e}")
            return False
