import json
from datetime import datetime
from typing import Dict, List
from concurrent.futures import ThreadPoolExecutor, as_completed

from collectors.realtime_rank.nate_rank import NateRankCollector
from collectors.realtime_rank.naver_datalab import NaverDataLabCollector
from collectors.realtime_rank.daum_rank import DaumRankCollector
from collectors.realtime_rank.signal_bz import SignalBzCollector
from collectors.realtime_rank.google_trends import GoogleTrendsCollector
from collectors.realtime_rank.zum_rank import ZumRankCollector
from database.supabase_client import get_supabase
from analyzers.celeb_detector import CelebDetector
from collectors.post_filter import GAME_KEYWORDS, SPORTS_KEYWORDS, ISSUE_OVERRIDE_KEYWORDS
from analyzers.sentiment import classify_category
from utils.logger import logger


class RealTimeRankCollector:
    """
    6개 포털 실시간 검색순위 통합 수집기
    병렬 수집 → 가중치 병합 → Supabase 저장
    """

    # 정치/정치인 관련 필터링 키워드
    POLITICS_FILTER = {
        # 정치 일반
        "대통령", "국회", "여당", "야당", "정당", "국무총리", "총리",
        "청와대", "용산", "대통령실", "비서실", "국정원",
        "국회의원", "의원", "장관", "차관", "비대위", "대표",
        "선거", "투표", "개표", "당선", "낙선", "출마", "공천",
        "총선", "대선", "보궐선거", "재보선",
        "여의도", "국정감사", "국정조사", "탄핵", "인사청문",
        "정치", "정권", "정부", "내각", "개각",
        # 정당
        "더불어민주당", "민주당", "국민의힘", "개혁신당",
        "조국혁신당", "진보당", "정의당", "새로운미래",
        # 주요 정치인 (이름은 계속 업데이트 필요)
        "이재명", "한덕수", "김민석 총리", "윤석열",
        "이준석", "조국", "한동훈", "김기현", "추미애",
        "홍준표", "유승민", "안철수", "심상정", "나경원",
        "김부겸", "정세균", "원희룡", "오세훈", "박영선",
    }

    # 연예/엔터 키워드 - 이게 포함되면 정치 필터 무시 (연예인+정치 조합은 수집)
    ENTERTAINMENT_KEYWORDS = {
        # 직업/분야
        "배우", "가수", "아이돌", "래퍼", "MC", "코미디언", "개그맨",
        "모델", "연예인", "셀럽", "인플루언서", "유튜버", "BJ",
        "감독", "프로듀서", "작곡가", "안무가",
        # 활동
        "드라마", "영화", "예능", "콘서트", "컴백", "신곡", "앨범",
        "뮤직비디오", "MV", "촬영", "출연", "캐스팅", "시청률",
        "음원", "차트", "1위", "데뷔", "은퇴", "열애", "결혼",
        "이혼", "스캔들", "팬미팅", "굿즈", "화보", "광고",
        # 주요 연예인 (자주 언급되는)
        "아이유", "뉴진스", "방탄소년단", "BTS", "블랙핑크",
        "에스파", "세븐틴", "스트레이키즈", "르세라핌", "아이브",
        "송강", "박서준", "이도현", "김수현", "전지현",
        "수지", "아이린", "카리나", "장원영", "안유진",
    }

    # 기업/경제 필터링 키워드
    COMPANY_FILTER = {
        # 대기업/그룹
        "삼성전자", "삼성물산", "삼성SDI", "삼성바이오", "삼성중공업",
        "SK하이닉스", "SK텔레콤", "SKT", "SK이노베이션",
        "LG전자", "LG화학", "LG에너지", "LG디스플레이",
        "현대자동차", "현대차", "현대모비스", "현대건설",
        "기아", "기아차", "포스코", "롯데", "롯데케미칼",
        "한화에어로스페이스", "한화오션", "한화솔루션",
        "카카오", "카카오뱅크", "카카오페이",
        "네이버", "라인", "쿠팡", "배달의민족", "토스",
        "두산", "두산에너빌리티", "두산밥캣",
        "CJ", "CJ대한통운", "GS", "GS칼텍스",
        "셀트리온", "에코프로", "에코프로비엠",
        # 경제/금융
        "코스피", "코스닥", "나스닥", "다우존스", "S&P",
        "환율", "금리", "기준금리", "국채", "채권",
        "주가", "상장", "IPO", "공모주", "유상증자",
        "배당", "실적", "분기", "매출", "영업이익",
        "시가총액", "시총", "주주총회", "정기주총",
        "ETF", "펀드", "선물", "옵션",
        # 기업 일반
        "기업가치", "제고", "정관", "가결", "의결",
    }

    # 가중치: 네이트(0.3), 네이버(0.3), 다음(0.15), Signal(0.1), Google(0.1), ZUM(0.05)
    WEIGHTS = {
        "nate": 0.30,
        "naver_datalab": 0.30,
        "daum": 0.15,
        "signal_bz": 0.10,
        "google_trends": 0.10,
        "zum": 0.05,
    }

    def __init__(self):
        self.celeb_detector = CelebDetector()
        self.collectors = {
            "nate": NateRankCollector(),
            "naver_datalab": NaverDataLabCollector(),
            "daum": DaumRankCollector(),
            "signal_bz": SignalBzCollector(),
            "google_trends": GoogleTrendsCollector(),
            "zum": ZumRankCollector(),
        }

    def collect_all(self) -> Dict[str, List[Dict]]:
        """모든 포털에서 병렬 수집"""
        results = {}

        with ThreadPoolExecutor(max_workers=6) as executor:
            future_to_source = {
                executor.submit(collector.safe_fetch): source
                for source, collector in self.collectors.items()
            }

            for future in as_completed(future_to_source):
                source = future_to_source[future]
                try:
                    results[source] = future.result()
                except Exception as e:
                    logger.error(f"[{source}] 수집 실패: {e}")
                    results[source] = []

        total = sum(len(v) for v in results.values())
        logger.info(f"전체 수집 완료: {total}건 (포털 {len(results)}개)")
        return results

    def merge_rankings(self, all_rankings: Dict[str, List[Dict]]) -> List[Dict]:
        """6개 포털 순위를 통합하여 최종 순위 생성"""
        keyword_scores: Dict[str, float] = {}
        keyword_details: Dict[str, Dict] = {}

        for source, rankings in all_rankings.items():
            weight = self.WEIGHTS.get(source, 0)
            for item in rankings:
                keyword = item.get("keyword", item.get("name", ""))
                if not keyword:
                    continue

                # 정치 키워드 필터링
                if self._is_politics(keyword):
                    continue

                # 기업/경제 키워드 필터링
                if self._is_company(keyword):
                    continue

                # 게임/스포츠 필터링 (선수 이슈·사건은 통과)
                if self._is_game_or_sports(keyword):
                    continue

                rank = item.get("rank", 999)

                # 순위가 높을수록 점수가 높음 (max 20위까지)
                score = max(0, 20 - rank) * weight

                if keyword not in keyword_scores:
                    keyword_scores[keyword] = 0
                    keyword_details[keyword] = {}

                keyword_scores[keyword] += score
                keyword_details[keyword][source] = rank

        # 점수 기준 정렬
        merged = []
        sorted_keywords = sorted(keyword_scores.items(), key=lambda x: x[1], reverse=True)

        for rank, (keyword, score) in enumerate(sorted_keywords, 1):
            appearances = len([v for v in keyword_details[keyword].values() if v <= 20])
            merged.append({
                "keyword": keyword,
                "final_rank": rank,
                "score": round(score, 2),
                "appearances": appearances,
                "detail": keyword_details[keyword],
            })

        return merged[:100]

    def _is_politics(self, keyword: str) -> bool:
        """
        순수 정치 키워드만 제외, 연예인+정치 조합은 통과

        예) "이재명 대통령 수여" → 정치만 → 제외
        예) "아이유 국회 공연" → 연예+정치 → 통과
        예) "BTS 대통령 만찬" → 연예+정치 → 통과
        """
        has_politics = any(p in keyword for p in self.POLITICS_FILTER)
        if not has_politics:
            return False

        # 1) 정적 연예 키워드 체크
        has_entertainment = any(e in keyword for e in self.ENTERTAINMENT_KEYWORDS)
        if has_entertainment:
            return False

        # 2) DB에 등록된 연예인 이름 체크 (자동 감지된 연예인 포함)
        known_celebs = self.celeb_detector.get_known_celebs()
        has_celeb = any(c in keyword for c in known_celebs)
        if has_celeb:
            return False

        return True

    @staticmethod
    def _is_game_or_sports(keyword: str) -> bool:
        """
        순수 게임/스포츠 키워드 제외
        단, 선수 개별 이슈·사건이면 통과
        """
        is_game = any(g in keyword for g in GAME_KEYWORDS)
        is_sports = any(s in keyword for s in SPORTS_KEYWORDS)

        if not is_game and not is_sports:
            return False

        # 이슈/사건 키워드가 함께 있으면 통과
        has_issue = any(i in keyword for i in ISSUE_OVERRIDE_KEYWORDS)
        if has_issue:
            return False

        return True

    def _is_company(self, keyword: str) -> bool:
        """
        순수 기업/경제 키워드 제외
        연예인+기업(광고, 논란 등)은 통과
        """
        has_company = any(c in keyword for c in self.COMPANY_FILTER)
        if not has_company:
            return False

        # 연예 키워드가 함께 있으면 통과
        has_ent = any(e in keyword for e in self.ENTERTAINMENT_KEYWORDS)
        if has_ent:
            return False

        # DB 등록 연예인이 함께 있으면 통과
        known = self.celeb_detector.get_known_celebs()
        if any(c in keyword for c in known):
            return False

        # 이슈/사건 키워드가 있으면 통과 (기업 비리, 사고 등)
        has_issue = any(i in keyword for i in ISSUE_OVERRIDE_KEYWORDS)
        if has_issue:
            return False

        return True

    def save_to_db(self, merged_rankings: List[Dict]) -> bool:
        """통합 순위를 Supabase에 저장"""
        try:
            supabase = get_supabase()
            now = datetime.now().isoformat()

            rows = [
                {
                    "keyword": item["keyword"],
                    "final_rank": item["final_rank"],
                    "score": item["score"],
                    "appearances": item["appearances"],
                    "detail": item["detail"],
                    "category": classify_category(item["keyword"]),
                    "created_at": now,
                }
                for item in merged_rankings
            ]

            # Supabase는 한번에 여러 행 insert 가능
            supabase.table("realtime_rankings").insert(rows).execute()
            logger.info(f"DB 저장 완료: {len(rows)}개 키워드")
            return True

        except Exception as e:
            logger.error(f"DB 저장 실패: {e}")
            return False

    def run_once(self) -> List[Dict]:
        """한 번 수집 → 병합 → 연예인 감지 → 저장"""
        all_rankings = self.collect_all()
        merged = self.merge_rankings(all_rankings)

        # 수집된 키워드에서 새 연예인/인플루언서 자동 감지
        keywords = [item["keyword"] for item in merged]
        new_celebs = self.celeb_detector.process_keywords(keywords)
        if new_celebs:
            logger.info(f"새 연예인/인플루언서 자동 등록: {new_celebs}")

        self.save_to_db(merged)
        return merged
