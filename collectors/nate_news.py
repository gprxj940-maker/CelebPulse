from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.helpers import clean_text


class NateNewsCollector(BaseCollector):
    """네이트 뉴스 연예 카테고리 수집기"""

    def __init__(self):
        super().__init__("네이트 뉴스")
        self.base_url = "https://news.nate.com"

    def fetch(self) -> List[Dict]:
        return self.fetch_articles()

    def fetch_articles(self, category: str = "entertainment") -> List[Dict]:
        """연예 뉴스 기사 목록 수집"""
        url = f"{self.base_url}/section/entertainment/"
        resp = self.session.get(url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        articles = []

        # 기사 목록 셀렉터
        selectors = [
            ".mlt01 li a",
            ".postList .lt a",
            ".news_list li a",
            "ul.post_list li a",
        ]

        items = []
        for sel in selectors:
            items = soup.select(sel)
            if items:
                break

        for item in items[:30]:
            try:
                title = clean_text(item.get_text())
                href = item.get("href", "")
                if not title or not href:
                    continue

                url_full = href if href.startswith("http") else f"{self.base_url}{href}"

                articles.append({
                    "title": title,
                    "url": url_full,
                    "source": "nate",
                    "category": category,
                    "collected_at": datetime.now().isoformat(),
                })
            except Exception:
                continue

        return articles

    def parse_article(self, article_url: str) -> Dict:
        """기사 상세 내용 수집"""
        try:
            resp = self.session.get(article_url, timeout=10)
            resp.encoding = "utf-8"
            soup = BeautifulSoup(resp.text, "html.parser")

            title_el = soup.select_one("h3.arti_head_title, .articleSubecjt, #articleTitle")
            content_el = soup.select_one("#articleContetns, .arti_txt, .articleContetns")

            return {
                "title": clean_text(title_el.get_text()) if title_el else "",
                "content": clean_text(content_el.get_text()) if content_el else "",
                "url": article_url,
                "source": "nate",
            }
        except Exception:
            return {"title": "", "content": "", "url": article_url, "source": "nate"}
