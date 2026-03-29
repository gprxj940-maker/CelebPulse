from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector


class DaumRankCollector(BaseCollector):
    """
    다음 실시간 검색어 수집기 (requests + BS4, Selenium 미사용)
    다음은 2026-03-03 실검 부활
    """

    def __init__(self):
        super().__init__("다음 실검")
        self.url = "https://www.daum.net"

    def fetch(self) -> List[Dict]:
        resp = self.session.get(self.url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        rankings = []

        # 다음 실시간 검색어 영역 파싱 (여러 셀렉터 시도)
        selectors = [
            ".rank_cont .list_hotissue .item_issue a",
            ".realtime_part .list_mini li a",
            ".hotissue_layer .list_txt li a",
            "[data-tiara-layer='realtime'] a",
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
                "source": "daum",
                "timestamp": datetime.now().isoformat(),
            })

        return rankings
