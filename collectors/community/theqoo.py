from datetime import datetime
from typing import Dict, List, Optional
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.helpers import clean_text, parse_korean_number
from utils.logger import logger


class TheQooCommunityCollector(BaseCollector):
    """
    더쿠 스퀘어 실시간 수집기
    Cloudflare 보안 → cloudscraper 사용
    """

    def __init__(self):
        super().__init__("더쿠")
        self.base_url = "https://theqoo.net"
        self._init_scraper()

    def _init_scraper(self):
        """cloudscraper 초기화 (Cloudflare 우회)"""
        try:
            import cloudscraper
            self.scraper = cloudscraper.create_scraper(
                browser={"browser": "chrome", "platform": "windows"}
            )
        except ImportError:
            logger.warning("cloudscraper 미설치, 기본 requests 사용")
            self.scraper = self.session

    def fetch(self) -> List[Dict]:
        return self.fetch_weekly_best()

    def fetch_weekly_best(self, limit: int = 50) -> List[Dict]:
        """주간 인기글 수집 (조회수 순)"""
        # 더쿠 인기글: /index.php?mid=hot 또는 /hot
        urls = [
            f"{self.base_url}/hot",
            f"{self.base_url}/index.php?mid=hot",
            f"{self.base_url}/square&sort_index=readed_count&order_type=desc",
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
            # fallback: 일반 스퀘어
            resp = self.scraper.get(f"{self.base_url}/square", timeout=15)
            resp.encoding = "utf-8"
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.content, "html.parser")
        posts = []

        # 더쿠 게시글 셀렉터 (여러 패턴 시도)
        selectors = [
            "table.bd_lst tbody tr",
            ".list_item",
            "table.bt_lst tbody tr",
        ]

        items = []
        for sel in selectors:
            items = soup.select(sel)
            if items:
                break

        for item in items[:limit]:
            try:
                # 제목
                title_el = (
                    item.select_one(".title a")
                    or item.select_one("td.title a")
                    or item.select_one("a.hx")
                )
                if not title_el:
                    continue

                title = clean_text(title_el.get_text())
                href = title_el.get("href", "")
                post_id = href.split("/")[-1] if href else ""

                # 조회수/댓글수
                views_el = item.select_one(".m_no") or item.select_one(".count")
                comments_el = item.select_one(".comment_count") or item.select_one(".replyNum")

                views = parse_korean_number(views_el.get_text()) if views_el else 0
                comments = parse_korean_number(comments_el.get_text()) if comments_el else 0

                posts.append({
                    "post_id": post_id,
                    "platform": "theqoo",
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

    def fetch_post_details(self, post_url: str) -> Optional[Dict]:
        """특정 게시글 상세 (본문 + 댓글)"""
        try:
            resp = self.scraper.get(post_url, timeout=15)
            resp.encoding = "utf-8"
            soup = BeautifulSoup(resp.content, "html.parser")

            content_el = (
                soup.select_one(".document_content")
                or soup.select_one(".rd_body")
                or soup.select_one(".content")
            )
            content = clean_text(content_el.get_text()) if content_el else ""

            comments = []
            for c in soup.select(".comment_item, .fdb_lst_ul li")[:100]:
                text_el = c.select_one(".comment_text, .comment")
                if text_el:
                    comments.append(clean_text(text_el.get_text()))

            return {"content": content, "comments": comments}
        except Exception as e:
            logger.error(f"더쿠 상세 수집 실패: {e}")
            return None
