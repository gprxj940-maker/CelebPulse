from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.logger import logger


class GoogleTrendsCollector(BaseCollector):
    """
    Google Trends 한국 급상승 검색어
    RSS 피드 사용 (pytrends가 불안정하므로 대체)
    """

    def __init__(self):
        super().__init__("Google Trends")
        self.rss_url = "https://trends.google.co.kr/trending/rss?geo=KR"

    def fetch(self) -> List[Dict]:
        try:
            resp = self.session.get(self.rss_url, timeout=10)
            resp.encoding = "utf-8"

            soup = BeautifulSoup(resp.content, "xml")
            rankings = []

            items = soup.find_all("item")
            for idx, item in enumerate(items[:20], 1):
                title = item.find("title")
                if not title:
                    continue

                keyword = title.get_text(strip=True)
                rankings.append({
                    "rank": idx,
                    "keyword": keyword,
                    "change": "new",
                    "source": "google_trends",
                    "timestamp": datetime.now().isoformat(),
                })

            return rankings

        except Exception as e:
            # RSS 실패 시 pytrends 시도
            logger.debug(f"Google RSS 실패, pytrends 시도: {e}")
            return self._fetch_pytrends()

    def _fetch_pytrends(self) -> List[Dict]:
        try:
            from pytrends.request import TrendReq
            pt = TrendReq(hl="ko", tz=540)
            df = pt.trending_searches(pn="south_korea")

            rankings = []
            for idx, row in df.iterrows():
                if idx >= 20:
                    break
                rankings.append({
                    "rank": idx + 1,
                    "keyword": row[0],
                    "change": "new",
                    "source": "google_trends",
                    "timestamp": datetime.now().isoformat(),
                })
            return rankings
        except Exception as e:
            logger.warning(f"Google Trends 수집 실패: {e}")
            return []
