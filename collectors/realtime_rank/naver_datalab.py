from datetime import datetime, timedelta
from typing import Dict, List, Optional
import requests
from collectors.base_collector import BaseCollector
from config.settings import settings


class NaverDataLabCollector(BaseCollector):
    """
    네이버 데이터랩 검색 트렌드 API
    API 키가 없으면 스킵
    """

    def __init__(self):
        super().__init__("네이버 데이터랩")
        self.api_url = "https://openapi.naver.com/v1/datalab/search"

    def fetch(self) -> List[Dict]:
        if not settings.has_naver_api():
            return []

        top_keywords = ["뉴진스", "아이유", "방탄소년단", "에스파", "세븐틴"]
        results = []

        for idx, keyword in enumerate(top_keywords, 1):
            trend = self._fetch_trend(keyword)
            if trend:
                trend["rank"] = idx
                results.append(trend)

        return results

    def _fetch_trend(self, keyword: str, period_days: int = 7) -> Optional[Dict]:
        headers = {
            "X-Naver-Client-Id": settings.naver_client_id,
            "X-Naver-Client-Secret": settings.naver_client_secret,
            "Content-Type": "application/json",
        }

        end_date = datetime.now().strftime("%Y-%m-%d")
        start_date = (datetime.now() - timedelta(days=period_days)).strftime("%Y-%m-%d")

        payload = {
            "startDate": start_date,
            "endDate": end_date,
            "timeUnit": "date",
            "keywordGroups": [{"groupName": keyword, "keywords": [keyword]}],
        }

        try:
            resp = requests.post(self.api_url, headers=headers, json=payload, timeout=10)
            if resp.status_code != 200:
                return None

            data = resp.json()
            ratios = data["results"][0]["data"]
            values = [r["ratio"] for r in ratios]

            return {
                "keyword": keyword,
                "ratio": values,
                "trend": self._calculate_trend(values),
                "avg_score": sum(values) / len(values) if values else 0,
                "source": "naver_datalab",
                "timestamp": datetime.now().isoformat(),
            }
        except Exception:
            return None

    @staticmethod
    def _calculate_trend(values: List[float]) -> str:
        if not values or len(values) < 2:
            return "stable"

        mid = len(values) // 2
        first_avg = sum(values[:mid]) / mid if mid > 0 else 0
        second_avg = sum(values[mid:]) / (len(values) - mid) if (len(values) - mid) > 0 else 0

        if first_avg == 0:
            return "stable"

        diff_ratio = (second_avg - first_avg) / first_avg * 100
        if diff_ratio > 20:
            return "up"
        elif diff_ratio < -20:
            return "down"
        return "stable"
