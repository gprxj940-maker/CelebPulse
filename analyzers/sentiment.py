from typing import Dict

# 한국어 감성 사전 (간이 버전)
POSITIVE_WORDS = {
    "좋다", "최고", "사랑", "대박", "감동", "축하", "기대", "멋지", "예쁘",
    "훌륭", "완벽", "행복", "짱", "굿", "미쳤", "인정", "레전드", "갓",
    "존경", "감사", "응원", "성공", "우승", "1위", "올킬", "역대급",
    "실력", "매력", "귀엽", "잘생", "미모", "천재", "신곡", "명곡",
}

NEGATIVE_WORDS = {
    "싫다", "최악", "실망", "논란", "혐오", "비판", "욕", "사기",
    "거짓", "범죄", "폭행", "살인", "혐의", "체포", "기소", "고소",
    "도주", "뇌물", "비리", "학폭", "갑질", "성추행", "불법",
    "쓰레기", "그만", "별로", "망했", "폭망", "실패", "꺼져",
    "악플", "조작", "해명", "물의", "파문", "적발",
    # 대형 사건/재난
    "방화", "화재", "인명피해", "사망", "사상자", "실종", "붕괴",
    "폭발", "테러", "납치", "감금", "묻지마", "흉기", "칼부림",
    "음주운전", "뺑소니", "전복", "추락", "참사", "재난",
    "학대", "아동학대", "성폭행", "스토킹", "마약", "투약",
    "횡령", "배임", "탈세", "사망사고", "연쇄", "총기",
}

# 사회이슈 자동분류용 키워드 (카테고리2)
SOCIAL_ISSUE_KEYWORDS = {
    # 강력범죄
    "살인", "방화", "폭행", "흉기", "칼부림", "묻지마", "납치", "감금",
    "성폭행", "스토킹", "총기", "연쇄", "테러",
    # 재난/사고
    "화재", "폭발", "붕괴", "추락", "전복", "참사", "재난", "인명피해",
    "사망사고", "사상자", "실종",
    # 법적/사회
    "검찰", "경찰", "수사", "체포", "기소", "판결", "구속", "영장",
    "횡령", "배임", "뇌물", "탈세", "비리",
    # 사회문제
    "학대", "아동학대", "학폭", "갑질", "마약", "투약", "음주운전",
    "뺑소니", "도주", "사기", "불법", "성추행",
}


def classify_category(text: str) -> str:
    """텍스트에 사회이슈 키워드가 포함되면 'social_issue', 아니면 'entertainment'"""
    if any(kw in text for kw in SOCIAL_ISSUE_KEYWORDS):
        return "social_issue"
    return "entertainment"


class SentimentAnalyzer:
    """
    한국어 감성 분석기 (경량)
    TextBlob + 한국어 감성사전 병행
    """

    def analyze(self, text: str) -> Dict:
        """
        텍스트 감성 분석

        Returns:
            {
                "score": 0.75,       # -1.0 ~ 1.0
                "label": "positive", # positive/negative/neutral
                "positive_count": 3,
                "negative_count": 1,
            }
        """
        if not text:
            return {"score": 0, "label": "neutral", "positive_count": 0, "negative_count": 0}

        text_lower = text.lower()

        pos_count = sum(1 for w in POSITIVE_WORDS if w in text_lower)
        neg_count = sum(1 for w in NEGATIVE_WORDS if w in text_lower)

        total = pos_count + neg_count
        if total == 0:
            # TextBlob fallback (영어 기반이라 정확도 낮지만 보조)
            try:
                from textblob import TextBlob
                blob = TextBlob(text)
                tb_score = blob.sentiment.polarity
                return {
                    "score": round(tb_score, 2),
                    "label": "positive" if tb_score > 0.1 else "negative" if tb_score < -0.1 else "neutral",
                    "positive_count": 0,
                    "negative_count": 0,
                }
            except Exception:
                return {"score": 0, "label": "neutral", "positive_count": 0, "negative_count": 0}

        score = (pos_count - neg_count) / total

        if score > 0.2:
            label = "positive"
        elif score < -0.2:
            label = "negative"
        else:
            label = "neutral"

        return {
            "score": round(score, 2),
            "label": label,
            "positive_count": pos_count,
            "negative_count": neg_count,
        }

    def analyze_batch(self, texts: list[str]) -> Dict:
        """여러 텍스트의 평균 감성"""
        if not texts:
            return {"avg_score": 0, "label": "neutral", "count": 0}

        results = [self.analyze(t) for t in texts]
        avg = sum(r["score"] for r in results) / len(results)

        return {
            "avg_score": round(avg, 2),
            "label": "positive" if avg > 0.2 else "negative" if avg < -0.2 else "neutral",
            "count": len(results),
        }
