import re
from datetime import datetime, timedelta


def clean_text(text: str) -> str:
    """HTML 태그 제거 + 공백 정리"""
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_korean_number(text: str) -> int:
    """'1.2만' → 12000, '3,456' → 3456 등 한국식 숫자 파싱"""
    if not text:
        return 0
    text = text.strip().replace(",", "")

    match = re.match(r"([\d.]+)\s*만", text)
    if match:
        return int(float(match.group(1)) * 10000)

    match = re.match(r"([\d.]+)\s*천", text)
    if match:
        return int(float(match.group(1)) * 1000)

    try:
        return int(float(text))
    except ValueError:
        return 0


def time_ago(dt: datetime) -> str:
    """datetime → '3분 전', '2시간 전' 등"""
    if not dt:
        return ""
    diff = datetime.now() - dt
    seconds = diff.total_seconds()

    if seconds < 60:
        return f"{int(seconds)}초 전"
    elif seconds < 3600:
        return f"{int(seconds // 60)}분 전"
    elif seconds < 86400:
        return f"{int(seconds // 3600)}시간 전"
    else:
        return f"{int(seconds // 86400)}일 전"


def normalize_keyword(keyword: str) -> str:
    """키워드 정규화 (공백 제거, 소문자)"""
    if not keyword:
        return ""
    return re.sub(r"\s+", " ", keyword).strip()
