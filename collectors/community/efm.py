from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.helpers import clean_text, parse_korean_number


class EFCommunityCollector(BaseCollector):
    """
    에펨코리아 수집기
    Cloudflare 보호 있을 수 있으므로 cloudscraper 병행
    """

    def __init__(self):
        super().__init__("에펨코리아")
        self.base_url = "https://www.fmkorea.com"
        self._init_scraper()

    def _init_scraper(self):
        try:
            import cloudscraper
            self.scraper = cloudscraper.create_scraper(
                browser={"browser": "chrome", "platform": "windows"}
            )
        except ImportError:
            self.scraper = self.session

    def fetch(self) -> List[Dict]:
        return self.fetch_best_posts()

    def fetch_best_posts(self, limit: int = 50) -> List[Dict]:
        """주간 인기글 수집 (조회수 순)"""
        # /best?range=7d 또는 /best?sort=comment_count (주간 인기)
        urls = [
            f"{self.base_url}/best?range=7d",
            f"{self.base_url}/best?order_type=views",
            f"{self.base_url}/best",
        ]
        resp = None
        for url in urls:
            try:
                resp = self.scraper.get(url, timeout=15)
                resp.encoding = "utf-8"
                if resp.status_code == 200 and len(resp.text) > 1000:
                    break
            except Exception:
                continue

        if not resp or resp.status_code != 200:
            resp = self.scraper.get(f"{self.base_url}/best", timeout=15)
            resp.encoding = "utf-8"
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.content, "html.parser")
        posts = []

        rows = soup.select("li.li, tr.tb, .li_best")

        for row in rows[:limit]:
            try:
                title_el = (
                    row.select_one(".title a")
                    or row.select_one("h3.title a")
                    or row.select_one("a.hx")
                )
                if not title_el:
                    continue

                title = clean_text(title_el.get_text())
                href = title_el.get("href", "")

                views_el = row.select_one(".count, .m_no_voted")
                comments_el = row.select_one(".comment_count, .replyNum")

                views = parse_korean_number(views_el.get_text()) if views_el else 0
                comments = parse_korean_number(comments_el.get_text()) if comments_el else 0

                post_id = href.split("/")[-1] if href else ""

                posts.append({
                    "post_id": post_id,
                    "platform": "fmkorea",
                    "title": title,
                    "url": f"{self.base_url}{href}" if href.startswith("/") else href,
                    "views": views,
                    "comments": comments,
                    "likes": 0,
                    "posted_at": datetime.now().isoformat(),
                    "collected_at": datetime.now().isoformat(),
                })
            except Exception:
                continue

        return posts
