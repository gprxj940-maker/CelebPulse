from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector


class SignalBzCollector(BaseCollector):
    """
    Signal.bz 통합 검색어 수집기
    네이버/다음 종합 실시간 검색어
    """

    def __init__(self):
        super().__init__("Signal.bz")
        self.url = "https://signal.bz/"

    def fetch(self) -> List[Dict]:
        resp = self.session.get(self.url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        rankings = []

        # Signal.bz 검색어 목록
        selectors = [
            ".rank-text",
            ".keyword-text",
            "ol.signal-list li a",
            ".popular-keyword a",
        ]

        items = []
        for sel in selectors:
            items = soup.select(sel)
            if items:
                break

        for idx, item in enumerate(items[:20], 1):
            keyword = item.get_text(strip=True)
            if not keyword:
                continue
            rankings.append({
                "rank": idx,
                "keyword": keyword,
                "change": "stable",
                "source": "signal_bz",
                "timestamp": datetime.now().isoformat(),
            })

        return rankings
