from datetime import datetime
from typing import Dict, List
from bs4 import BeautifulSoup
from collectors.base_collector import BaseCollector
from utils.helpers import clean_text, parse_korean_number


class NateCommentCollector(BaseCollector):
    """네이트 뉴스 댓글 수집기"""

    def __init__(self):
        super().__init__("네이트 댓글")

    def fetch(self) -> List[Dict]:
        return []

    def fetch_comments(self, article_url: str) -> List[Dict]:
        """기사 댓글 수집"""
        try:
            resp = self.session.get(article_url, timeout=10)
            resp.encoding = "utf-8"
            soup = BeautifulSoup(resp.text, "html.parser")

            comments = []
            for item in soup.select(".comment, .cmt_item, .lst_comment li")[:100]:
                author_el = item.select_one(".id, .nick, .comment_author")
                content_el = item.select_one(".txt, .comment_text, .usertxt")
                likes_el = item.select_one(".like, .btn_recommend, .u_cnt")

                author = clean_text(author_el.get_text()) if author_el else ""
                content = clean_text(content_el.get_text()) if content_el else ""
                likes = parse_korean_number(likes_el.get_text()) if likes_el else 0

                if content:
                    comments.append({
                        "author": author,
                        "content": content,
                        "likes": likes,
                        "created_at": datetime.now().isoformat(),
                    })

            return comments
        except Exception:
            return []
