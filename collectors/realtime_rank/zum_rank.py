import re
from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector


class ZumRankCollector(BaseCollector):
    """ZUM 실시간 검색어 수집기"""

    def __init__(self):
        super().__init__("ZUM")
        self.url = "https://zum.com/"

    def fetch(self) -> List[Dict]:
        resp = self.session.get(self.url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        rankings = []

        items = soup.select(".issue-word-list__keyword-item")

        for idx, item in enumerate(items[:20], 1):
            text = item.get_text(strip=True)
            # '1배우 이상보 사망' → 앞 숫자 제거, 뒤 변동 숫자 제거
            keyword = re.sub(r"^\d+", "", text).strip()
            keyword = re.sub(r"\d+$", "", keyword).strip()

            if not keyword:
                continue

            rankings.append({
                "rank": idx,
                "keyword": keyword,
                "change": "stable",
                "source": "zum",
                "timestamp": datetime.now().isoformat(),
            })

        return rankings
