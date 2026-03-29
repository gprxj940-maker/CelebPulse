import re
from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector


class NateRankCollector(BaseCollector):
    """
    네이트 실시간 검색어 수집기
    메인 페이지에서 news.nate.com/search 링크 추출
    """

    def __init__(self):
        super().__init__("네이트 실검")
        self.url = "https://www.nate.com/"

    def fetch(self) -> List[Dict]:
        resp = self.session.get(self.url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        rankings = []

        for idx, a in enumerate(soup.select('a[href*="news.nate.com/search"]'), 1):
            text = a.get_text(strip=True)
            # 'new', '상승1', '하락2' 등 변동 표시 제거
            keyword = re.sub(r"(new|상승|하락|유지)\d*$", "", text).strip()
            keyword = re.sub(r"\d+$", "", keyword).strip()

            if not keyword:
                continue

            rankings.append({
                "rank": idx,
                "keyword": keyword,
                "change": self._detect_change(text),
                "source": "nate",
                "timestamp": datetime.now().isoformat(),
            })

        return rankings

    @staticmethod
    def _detect_change(text: str) -> str:
        if "new" in text:
            return "new"
        elif "상승" in text:
            return "up"
        elif "하락" in text:
            return "down"
        return "stable"
