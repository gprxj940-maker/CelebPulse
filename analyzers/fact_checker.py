from typing import Dict, Optional
from database.supabase_client import get_supabase
from utils.logger import logger


# 소스별 신뢰도 분류
SOURCE_LEVELS = {
    "verified": ["공식발표", "보도자료", "경찰청", "검찰청"],
    "confirmed": ["연합뉴스", "YTN", "JTBC", "KBS", "MBC", "뉴스1", "nate"],
    "reported": ["네이트뉴스", "다음뉴스", "오마이뉴스"],
    "rumor": ["theqoo", "dcinside", "fmkorea"],
}


class FactChecker:
    """뉴스 신뢰도/확인율 계산"""

    WEIGHTS = {
        "verified": 100,
        "confirmed": 80,
        "reported": 60,
        "rumor": 30,
        "unverified": 10,
    }

    def classify_source(self, source: str) -> str:
        """소스를 신뢰도 레벨로 분류"""
        source_lower = source.lower()
        for level, keywords in SOURCE_LEVELS.items():
            if any(k.lower() in source_lower for k in keywords):
                return level
        return "unverified"

    def calculate_credibility(
        self, keyword: str, time_period: str = "24h"
    ) -> Optional[Dict]:
        """
        키워드의 확인율/신뢰도 계산

        Returns:
            {
                "keyword": "아이유",
                "overall_score": 72.5,
                "level": "confirmed",
                "breakdown": {"verified": 30, "confirmed": 45, ...},
                "recommendation": "기사 가능 (70% 이상)",
            }
        """
        try:
            supabase = get_supabase()

            # 해당 키워드 관련 기사의 소스 조회
            resp = (
                supabase.table("articles")
                .select("source")
                .ilike("title", f"%{keyword}%")
                .limit(200)
                .execute()
            )

            if not resp.data:
                return {
                    "keyword": keyword,
                    "overall_score": 0,
                    "level": "unverified",
                    "breakdown": {},
                    "recommendation": "데이터 부족",
                }

            # 레벨별 집계
            breakdown = {}
            for row in resp.data:
                level = self.classify_source(row.get("source", ""))
                breakdown[level] = breakdown.get(level, 0) + 1

            total = sum(breakdown.values())

            # 가중 평균 점수
            weighted_sum = sum(
                breakdown.get(level, 0) * weight
                for level, weight in self.WEIGHTS.items()
            )
            overall_score = weighted_sum / total if total > 0 else 0

            # 레벨 판정
            if overall_score >= 70:
                level = "confirmed"
                recommendation = "기사 가능 (확인율 70% 이상)"
            elif overall_score >= 40:
                level = "reported"
                recommendation = "추가 확인 필요 (확인율 40~70%)"
            else:
                level = "rumor"
                recommendation = "보도 보류 (확인율 40% 미만)"

            # 퍼센트 변환
            pct_breakdown = {
                k: round(v / total * 100, 1) if total > 0 else 0
                for k, v in breakdown.items()
            }

            return {
                "keyword": keyword,
                "overall_score": round(overall_score, 1),
                "level": level,
                "breakdown": pct_breakdown,
                "recommendation": recommendation,
            }

        except Exception as e:
            logger.error(f"신뢰도 계산 실패: {e}")
            return None

    def save_credibility(self, data: Dict) -> bool:
        """확인율 결과를 DB에 저장"""
        try:
            supabase = get_supabase()
            supabase.table("credibility_scores").insert({
                "keyword": data["keyword"],
                "overall_score": data["overall_score"],
                "level": data["level"],
                "verified_pct": data["breakdown"].get("verified", 0),
                "confirmed_pct": data["breakdown"].get("confirmed", 0),
                "reported_pct": data["breakdown"].get("reported", 0),
                "rumor_pct": data["breakdown"].get("rumor", 0),
                "recommendation": data["recommendation"],
            }).execute()
            return True
        except Exception as e:
            logger.error(f"신뢰도 저장 실패: {e}")
            return False
