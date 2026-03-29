from datetime import datetime, timedelta
from typing import Dict, List
from database.supabase_client import get_supabase
from analyzers.sentiment import SOCIAL_ISSUE_KEYWORDS
from utils.logger import logger


class TrendDetector:
    """
    급상승 이슈 감지

    감지 조건:
    - 검색순위 상위 20위 신규/급상승
    - 댓글 3배 이상 증가
    - 뉴스 2건 이상 동시 발생
    - 감성 급변 (긍→부, 부→긍)
    """

    SEVERITY_LEVELS = {
        "critical": "여러 포털 동시 급상승 + 뉴스 다수",
        "high": "2개 이상 포털 + 커뮤니티 반응",
        "medium": "1개 포털 상위 or 커뮤니티 급등",
        "low": "관심 수준",
    }

    def detect(self) -> List[Dict]:
        """급상승 이슈 탐지"""
        try:
            supabase = get_supabase()
            issues = []

            # 최근 검색순위에서 다중 포털 등장 키워드
            since = (datetime.now() - timedelta(hours=2)).isoformat()
            resp = (
                supabase.table("realtime_rankings")
                .select("keyword, appearances, score, final_rank")
                .gte("created_at", since)
                .lte("final_rank", 20)
                .order("score", desc=True)
                .limit(50)
                .execute()
            )

            if resp.data:
                for item in resp.data:
                    appearances = item.get("appearances", 0)
                    score = item.get("score", 0)

                    if appearances >= 4:
                        severity = "critical"
                    elif appearances >= 2:
                        severity = "high"
                    elif score >= 3:
                        severity = "medium"
                    else:
                        continue

                    # 사회이슈 키워드면 카테고리 자동 분류
                    keyword = item["keyword"]
                    category = "social_issue" if any(
                        sw in keyword for sw in SOCIAL_ISSUE_KEYWORDS
                    ) else "entertainment"

                    issues.append({
                        "keyword": keyword,
                        "trigger_type": "multi_portal_surge",
                        "severity": severity,
                        "category": category,
                        "detail": {
                            "appearances": appearances,
                            "score": score,
                            "rank": item.get("final_rank"),
                        },
                    })

            return issues

        except Exception as e:
            logger.error(f"급상승 감지 실패: {e}")
            return []

    def save_issues(self, issues: List[Dict]) -> int:
        """감지된 이슈를 DB에 저장"""
        if not issues:
            return 0

        try:
            supabase = get_supabase()
            rows = [
                {
                    "keyword": issue["keyword"],
                    "trigger_type": issue["trigger_type"],
                    "severity": issue["severity"],
                    "detail": issue["detail"],
                    "notified": False,
                }
                for issue in issues
            ]
            supabase.table("trending_issues").insert(rows).execute()
            logger.info(f"급상승 이슈 {len(rows)}건 저장")
            return len(rows)
        except Exception as e:
            logger.error(f"이슈 저장 실패: {e}")
            return 0
