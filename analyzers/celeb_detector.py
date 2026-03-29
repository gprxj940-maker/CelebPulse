"""
연예인/인플루언서 자동 감지 모듈

새 키워드가 수집되면:
1. 인물명 추출
2. 네이버 검색으로 연예인/인플루언서인지 확인
3. 맞으면 DB에 자동 등록
4. 이후 정치 필터에서 자동 예외 처리
"""
import re
from datetime import datetime
from typing import Dict, List, Optional, Set
from bs4 import BeautifulSoup
import requests
from database.supabase_client import get_supabase
from utils.logger import logger


# 연예/인플루언서 판별 키워드 (검색 결과에 이 단어가 있으면 연예인)
CELEB_INDICATORS = {
    "가수", "배우", "아이돌", "래퍼", "모델", "연예인", "탤런트",
    "코미디언", "개그맨", "MC", "방송인", "뮤지컬배우", "성우",
    "유튜버", "인플루언서", "BJ", "스트리머", "크리에이터", "틱토커",
    "걸그룹", "보이그룹", "솔로", "싱어송라이터",
    "감독", "프로듀서", "작곡가", "안무가", "셀럽",
    "소속사", "엔터테인먼트", "기획사",
    "팔로워", "구독자", "채널",
}

# 한국 이름 패턴 (2~4글자 한글)
NAME_PATTERN = re.compile(r"[가-힣]{2,4}")


class CelebDetector:
    """연예인/인플루언서 자동 감지 및 DB 등록"""

    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        })
        self._cache: Set[str] = set()  # 메모리 캐시 (이미 확인한 이름)
        self._load_cache()

    def _load_cache(self):
        """DB에서 기존 등록된 연예인 목록 로드"""
        try:
            supabase = get_supabase()
            resp = supabase.table("known_celebrities").select("name").execute()
            if resp.data:
                self._cache = {row["name"] for row in resp.data}
                logger.info(f"연예인 DB 로드: {len(self._cache)}명")
        except Exception:
            # 테이블이 없으면 무시 (첫 실행)
            self._cache = set()

    def get_known_celebs(self) -> Set[str]:
        """등록된 연예인 이름 전체 반환"""
        return self._cache.copy()

    def is_known_celeb(self, name: str) -> bool:
        """이미 등록된 연예인인지 확인"""
        return name in self._cache

    def extract_names(self, keyword: str) -> List[str]:
        """키워드에서 인물명 후보 추출 (일반 명사/정치인 제외)"""
        names = NAME_PATTERN.findall(keyword)
        stopwords = {
            # 정치
            "대통령", "국회", "총리", "장관", "의원", "선거", "정부", "정치",
            # 일반 명사
            "사건", "사고", "논란", "속보", "단독", "긴급", "사망", "실종",
            "배우", "가수", "감독", "작가", "선수", "코치", "기자", "아나운서",
            "오늘", "내일", "어제", "올해", "지금", "현재", "최근", "관련",
            "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종",
            "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
            "시작", "종료", "발표", "공개", "확인", "예정", "결과", "진행",
            "상승", "하락", "유지", "급등", "급락", "폭등", "폭락",
            "한국", "일본", "중국", "미국", "북한", "러시아",
            "구속", "기소", "체포", "수사", "재판", "판결",
            "경찰", "검찰", "법원", "시청", "구청",
            "콘서트", "컴백", "신곡", "앨범", "드라마", "영화", "예능",
            "프로야구", "야구", "축구", "농구", "배구", "골프",
        }
        # 정치인 이름도 제외
        from collectors.realtime_rank.merger import RealTimeRankCollector
        politicians = {
            name for name in RealTimeRankCollector.POLITICS_FILTER
            if NAME_PATTERN.fullmatch(name)  # 한글 이름 형태인 것만
        }
        blocked = stopwords | politicians
        return [n for n in names if n not in blocked and len(n) >= 2]

    # 정치인임을 나타내는 키워드 (이게 나오면 연예인 아님)
    POLITICIAN_INDICATORS = {
        "정치인", "국회의원", "대통령", "총리", "장관", "도지사", "시장",
        "당대표", "원내대표", "비례대표", "국무위원", "차관",
        "더불어민주당", "국민의힘", "민주당원", "보수", "진보",
    }

    def search_is_celeb(self, name: str) -> Optional[Dict]:
        """
        네이버 검색으로 연예인/인플루언서인지 확인

        Returns:
            {"name": "아이유", "category": "가수", "confirmed": True}
            또는 None (연예인 아님)
        """
        if self.is_known_celeb(name):
            return {"name": name, "category": "cached", "confirmed": True}

        try:
            # 네이버에서 "이름 연예인" 검색 (더 정확한 결과)
            url = f"https://search.naver.com/search.naver?where=nexearch&query={name}"
            resp = self.session.get(url, timeout=8)
            resp.encoding = "utf-8"
            soup = BeautifulSoup(resp.text, "html.parser")

            # 프로필 영역 텍스트만 추출 (전체 페이지 대신)
            profile = soup.select_one(
                ".people_info_area, .profile_card, .celeb_profile, "
                "[class*=celebrity], [class*=people], .knowledge_base_people, "
                ".info_group, .detail_profile"
            )

            # 프로필 영역이 있으면 그 안에서 판별
            check_text = profile.get_text() if profile else ""

            # 프로필이 없으면 상단 200자만 확인 (전체 페이지는 오감지 많음)
            if not check_text:
                top_area = soup.select_one(".scs_area, .api_nlu_area, .detail_box")
                check_text = top_area.get_text()[:500] if top_area else ""

            if not check_text:
                return None

            # 1) 정치인이면 즉시 제외
            is_politician = any(p in check_text for p in self.POLITICIAN_INDICATORS)
            if is_politician:
                return None

            # 2) 연예/인플루언서 키워드 매칭 (프로필 영역에서만)
            matched = [ind for ind in CELEB_INDICATORS if ind in check_text]

            if len(matched) >= 1 and profile:
                # 프로필 영역 있고 + 연예 키워드 1개 이상 → 연예인
                category = matched[0]
                logger.info(f"연예인 감지: {name} ({category})")
                return {"name": name, "category": category, "confirmed": True}

            if len(matched) >= 3:
                # 프로필 없어도 연예 키워드 3개 이상이면 연예인으로 판단
                category = matched[0]
                logger.info(f"연예인 감지 (강한 신호): {name} ({category})")
                return {"name": name, "category": category, "confirmed": True}

            return None

        except Exception as e:
            logger.debug(f"연예인 검색 실패 ({name}): {e}")
            return None

    def process_keywords(self, keywords: List[str]) -> List[str]:
        """
        키워드 목록에서 새 연예인을 감지하고 DB에 등록

        Returns: 새로 등록된 연예인 이름 리스트
        """
        new_celebs = []

        for keyword in keywords:
            names = self.extract_names(keyword)
            for name in names:
                if self.is_known_celeb(name):
                    continue

                if name in self._cache:
                    continue

                result = self.search_is_celeb(name)
                if result and result["confirmed"]:
                    self._register_celeb(name, result["category"])
                    new_celebs.append(name)
                else:
                    # 검색했는데 연예인 아닌 경우도 캐시 (재검색 방지)
                    self._cache.add(name)

        if new_celebs:
            logger.info(f"새 연예인 {len(new_celebs)}명 등록: {new_celebs}")

        return new_celebs

    def _register_celeb(self, name: str, category: str):
        """연예인을 DB에 등록"""
        try:
            supabase = get_supabase()
            supabase.table("known_celebrities").upsert({
                "name": name,
                "category": category,
                "detected_at": datetime.now().isoformat(),
            }, on_conflict="name").execute()

            self._cache.add(name)

        except Exception as e:
            logger.error(f"연예인 등록 실패 ({name}): {e}")
            # DB 실패해도 캐시에는 추가
            self._cache.add(name)
