import time
import random
from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.helpers import clean_text, parse_korean_number
from utils.logger import logger


class DCInsideCommunityCollector(BaseCollector):
    """
    디시인사이드 수집기
    차단 방지를 위해 요청 간격 랜덤화
    """

    def __init__(self):
        super().__init__("디시인사이드")
        self.base_url = "https://gall.dcinside.com"
        self.session.headers.update({
            "Referer": "https://gall.dcinside.com/",
        })

    def fetch(self) -> List[Dict]:
        # 디시 실시간 베스트 (주간 인기글, 조회수 순)
        posts = []
        for page in [1, 2]:
            posts += self.fetch_gallery_posts("hit", page=page, limit=50)
        return posts

    def fetch_gallery_posts(
        self, gallery_id: str = "hit", page: int = 1, limit: int = 50
    ) -> List[Dict]:
        """갤러리 게시글 수집 (실시간베스트 = 조회수 높은 글)"""
        url = f"{self.base_url}/board/lists/?id={gallery_id}&page={page}"
        resp = self.session.get(url, timeout=10)
        resp.encoding = "utf-8"

        soup = BeautifulSoup(resp.text, "html.parser")
        posts = []

        rows = soup.select("tr.ub-content")

        for row in rows[:limit]:
            try:
                # 공지 제외
                if row.select_one(".icon_notice"):
                    continue

                title_el = row.select_one(".gall_tit a:first-child")
                if not title_el:
                    continue

                title = clean_text(title_el.get_text())
                href = title_el.get("href", "")

                views_el = row.select_one(".gall_count")
                comments_el = row.select_one(".reply_numbox")
                likes_el = row.select_one(".gall_recommend")

                views = parse_korean_number(views_el.get_text()) if views_el else 0
                comments = parse_korean_number(comments_el.get_text()) if comments_el else 0
                likes = parse_korean_number(likes_el.get_text()) if likes_el else 0

                post_id = ""
                if "no=" in href:
                    post_id = href.split("no=")[-1].split("&")[0]

                posts.append({
                    "post_id": post_id,
                    "platform": "dcinside",
                    "title": title,
                    "url": f"{self.base_url}{href}" if href.startswith("/") else href,
                    "views": views,
                    "comments": comments,
                    "likes": likes,
                    "posted_at": datetime.now().isoformat(),
                    "collected_at": datetime.now().isoformat(),
                })

            except Exception:
                continue

        # 차단 방지: 랜덤 딜레이
        time.sleep(random.uniform(1, 3))
        return posts

    def fetch_keyword_posts(self, keyword: str, gallery_id: str = "hit") -> List[Dict]:
        """키워드로 게시글 검색"""
        url = (
            f"{self.base_url}/board/lists/?id={gallery_id}"
            f"&s_type=search_subject_memo&s_keyword={keyword}"
        )
        try:
            resp = self.session.get(url, timeout=10)
            resp.encoding = "utf-8"
            soup = BeautifulSoup(resp.text, "html.parser")

            posts = []
            for row in soup.select("tr.ub-content")[:30]:
                title_el = row.select_one(".gall_tit a:first-child")
                if title_el:
                    posts.append({
                        "platform": "dcinside",
                        "title": clean_text(title_el.get_text()),
                        "keyword": keyword,
                    })

            time.sleep(random.uniform(2, 5))
            return posts
        except Exception as e:
            logger.error(f"디시 키워드 검색 실패: {e}")
            return []
