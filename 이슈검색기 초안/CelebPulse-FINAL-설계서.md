> **이 문서는 Claude Code에서 구현하기 위한 설계서입니다.**
> Phase 1부터 순서대로 진행하세요. 각 Phase의 "Claude Code 프롬프트"를 복사해서 붙여넣으면 됩니다.
>
> 핵심 요약:
> - 연예 뉴스 + 사회 이슈 수집/분석 웹 서비스
> - 실시간 검색순위 6개 포털 통합
> - 키워드 언급률(%) + 확인율(%) 분석
> - 네이트 뉴스 + 더쿠 스퀘어 + 에펨코리아 + 디시 + 네이버 블로그
> - 무료 운영 (0원), Streamlit Cloud 배포
> - 사용자: 2명 (기자 본인 + 동료 1명)
> - 브라우저 접속 방식 (설치 불필요)

---

# CelebPulse FINAL - 뉴스 수집/분석 프로그램 최종 설계서

**최종 수정일**: 2026-03-29
**버전**: FINAL
**목표**: 무료(0원) 연예/사회이슈 뉴스 + 실시간 검색순위 + 커뮤니티 통합 분석 플랫폼

---

## 1. 프로젝트 개요

### 1.1 목적
연예인 뉴스, 사회 이슈(범죄, 논란, 도덕적 해이 등), 실시간 검색 트렌드를 자동 수집하고, 키워드 언급률/확인율을 분석하여 기자, 콘텐츠 크리에이터, 일반 사용자에게 제공하는 통합 분석 플랫폼

### 1.2 핵심 기능
- **연예 기사**: 네이트 뉴스 연예 카테고리 + 실시간 댓글 분석
- **사회 이슈**: 자동 급상승 이슈 감지 + 수동 키워드 등록
- **실시간 검색순위**: 6개 포털(네이트, 네이버 데이터랩, 다음, Signal.bz, Google Trends, ZUM) 통합 수집
- **커뮤니티 분석**: 더쿠 스퀘어, 에펨, 디시인사이드 실시간 추적
- **키워드 분석**: 언급률(%), 확인율(%), 감성도, 추세 분석
- **기자용 대시보드**: Streamlit 웹 인터페이스 + Telegram 알림
- **무료 배포**: Streamlit Cloud (자동 배포, 링크 공유만 가능)

### 1.3 변경 이력

| 버전 | 주요 변경사항 | 날짜 |
|------|-----------|------|
| v1.0 | 초기 설계 (단순 뉴스 수집) | - |
| v2.0 | 커뮤니티 통합 (더쿠, 에펨, 디시) | - |
| v3.0 | 실시간 검색순위 6개 포털 통합 + 언급률/확인율 + 사회이슈 카테고리 추가 | 2026-03-29 |
| FINAL | 배포 전략, 브랜딩, Phase 7 추가 | 2026-03-29 |

---

## 2. 브랜딩

### 2.1 앱 이름과 아이콘
**앱 이름**: CelebPulse
**슬로건**: "연예, 이슈를 감지하다"
**아이콘 스타일**: 레이더 스타일 (다크 슬레이트 배경 + 레이더 스윕 + 감지 도트)

### 2.2 아이콘 파일 (프로젝트에 포함)
```
static/
├── icon-512.png         (앱 아이콘, 512x512)
├── icon-192.png         (웹앱 홈스크린, 192x192)
├── favicon-64.png       (브라우저 탭, 64x64)
├── favicon-32.png       (파비콘 기본, 32x32)
└── icon.svg             (원본 벡터 파일)
```

### 2.3 색상 팔레트
```
Primary Color:        #6366f1 (Indigo)
Background:           #1e293b → #334155 (Slate Gradient)
Secondary BG:         #ffffff
Text Color:           #1e293b

감지 도트:
  - 🟡 #fbbf24 (Amber)    - 상승세
  - 🟢 #34d399 (Emerald)  - 확인됨
  - 🔴 #f472b6 (Pink)     - 부정적
  - 🔵 #60a5fa (Sky)      - 중립
  - 🟣 #c084fc (Purple)   - 급상승
```

### 2.4 Streamlit 테마 적용
```python
# .streamlit/config.toml
[server]
headless = true
port = 8501

[theme]
primaryColor = "#6366f1"
backgroundColor = "#f8fafc"
secondaryBackgroundColor = "#ffffff"
textColor = "#1e293b"
font = "sans serif"

# streamlit run 시작 시 적용됨
st.set_page_config(
    page_title="CelebPulse",
    page_icon="static/favicon-64.png",
    layout="wide",
    initial_sidebar_state="expanded"
)
```

---

## 3. 플랫폼 구성

### 3.1 데이터 수집 소스

```
┌─────────────────────────────────────────────────────────────────┐
│                    CelebPulse FINAL Data Flow                   │
└─────────────────────────────────────────────────────────────────┘

TIER 1: 뉴스 소스 (높은 신뢰도)
├─ Nate News (네이트 뉴스)
│  ├─ 카테고리: 연예/스타
│  ├─ URL: https://news.nate.com/section/entertainment/
│  └─ 수집: 크롤링 (BeautifulSoup4)
│
└─ News APIs (네이버 뉴스 등)
   └─ 크롤링 기반

TIER 2: 실시간 검색순위 (6개 포털)
├─ [주력] Nate Live Keywords (jsonLiveKeywordDataV1.js)
│  ├─ URL: https://www.nate.com/api/jsonLiveKeywordDataV1.js
│  ├─ 타입: JSON 응답 (안정적, 무료)
│  └─ 업데이트: 실시간
│
├─ Naver Data Lab (네이버 데이터랩)
│  ├─ API: SearchTrendAPI
│  ├─ Limit: 일 25,000건 (무료)
│  └─ 주기: 일단위
│
├─ Daum Real-Time Keywords (다음 실검)
│  ├─ URL: https://www.daum.net/
│  ├─ 부활: 2026년 3월 3일
│  └─ 수집: 크롤링
│
├─ Signal.bz (통합 검색어)
│  ├─ URL: https://signal.bz/
│  ├─ 범위: 네이버/다음 종합
│  └─ 수집: 크롤링
│
├─ Google Trends (한국 급상승)
│  ├─ 라이브러리: pytrends
│  ├─ 장점: 무료, 신뢰도 높음
│  └─ Limit: 일 약 1,000개
│
└─ ZUM Real-Time Keywords (ZUM 검색)
   ├─ URL: https://zum.com/
   └─ 수집: 크롤링

TIER 3: 커뮤니티 (실시간 여론)
├─ TheQoo (더쿠 스퀘어)
│  ├─ URL: https://www.theqoo.net/square
│  ├─ 플랫폼: XE 기반
│  ├─ 보안: Cloudflare 우회 필요
│  └─ 수집: requests + Cloudscraper
│
├─ EF (에펨)
│  ├─ URL: https://www.fm-world.jp/
│  └─ 수집: 크롤링
│
└─ DCInside (디시인사이드)
   ├─ 주요 갤러리: 연예인 개인 갤러리
   └─ 수집: 크롤링
```

### 3.2 카테고리 시스템 (2개)

#### **카테고리 1: 연예 (Entertainment)**
- **정의**: 연예인 뉴스, 스캔들, 신작 발표, 팬덤 이슈
- **수집 방법**:
  - 직접 키워드 등록 (연예인 이름, 작품명)
  - 네이트 뉴스 연예 랭킹 추적
  - 커뮤니티 자동 필터링
- **예시**: "아이유", "뉴진스", "이준호 열애", "악플 논란"

#### **카테고리 2: 사회 이슈 (Social Issues)**
- **정의**: 범죄, 법적 분쟁, 도덕적 문제, 사회 논란
- **수집 방법**:
  - 자동 급상승 감지 (검색순위 상위 유입 + 높은 댓글)
  - 수동 키워드 등록
  - 감정 분석으로 부정적 반응 감지
- **예시**: "살인사건", "도주사건", "뇌물혐의", "풍속저하", "학폭 논란"

### 3.3 자동 분류 로직

```python
def auto_categorize(article_data):
    """
    기사 제목, 내용, 검색순위 기반 자동 분류

    Returns: "entertainment" | "social_issue" | "unknown"
    """

    # Step 1: 키워드 매칭
    entertainment_keywords = [
        "연예", "배우", "가수", "드라마", "영화", "콘서트",
        "스캔들", "열애", "결혼", "출산", "입대", "복귀"
    ]

    social_keywords = [
        "살인", "범죄", "도주", "논란", "혐의", "검찰",
        "경찰", "수사", "체포", "기소", "판결", "도덕", "윤리"
    ]

    # Step 2: 감성 분석 (KoBERT 사용)
    sentiment = analyze_sentiment(article_data['content'])

    # Step 3: 검색순위 급상승 여부
    is_trending = check_trend_surge(article_data['keyword'])

    # Classification Logic
    if match_keywords(article_data['title'], entertainment_keywords):
        return "entertainment"
    elif match_keywords(article_data['title'], social_keywords):
        return "social_issue"
    elif is_trending and sentiment['score'] < 0.3:
        # 급상승 + 부정적 감정 → 사회이슈로 분류
        return "social_issue"
    else:
        return "unknown"
```

---

## 4. 실시간 검색순위 통합 모듈 (핵심 신규 기능)

### 4.1 아키텍처

```
┌──────────────────────────────────────────────────────────┐
│            RealTimeRankCollector (메인 클래스)            │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ├─ NateRankCollector (네이트 - JSON)                    │
│  ├─ NaverDataLabCollector (네이버 데이터랩 - API)        │
│  ├─ DaumRankCollector (다음 - 크롤링)                    │
│  ├─ SignalBzCollector (Signal.bz - 크롤링)               │
│  ├─ GoogleTrendsCollector (Google Trends - pytrends)     │
│  └─ ZumRankCollector (ZUM - 크롤링)                      │
│                                                          │
│  ├─ merge_rankings() → 통합 랭킹 생성                    │
│  └─ save_to_db() → SQLite 저장                           │
└──────────────────────────────────────────────────────────┘
```

### 4.2 각 수집기 상세 설계

#### **1) NateRankCollector (네이트 - 주력)**

```python
class NateRankCollector:
    """
    네이트 실시간 검색어 수집기 (가장 안정적)

    엔드포인트: https://www.nate.com/api/jsonLiveKeywordDataV1.js
    응답 형식:
    {
        "live_issue_keywords": [
            {"rank": 1, "keyword": "...", "search_count": 12345, "ratio": 15.2},
            ...
        ]
    }
    """

    def __init__(self, category: str = "all"):
        """
        Args:
            category (str): "all", "entertainment", "social"
        """
        self.base_url = "https://www.nate.com/api/"
        self.category = category
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        })

    def fetch_rankings(self) -> List[Dict]:
        """
        네이트 검색어 순위 실시간 수집

        Returns:
            [
                {
                    "rank": 1,
                    "keyword": "아이유",
                    "search_count": 45230,
                    "ratio": 8.5,  # 어제 대비 상승률 %
                    "change": "up/down/new",
                    "source": "nate"
                },
                ...
            ]
        """
        try:
            response = self.session.get(
                self.base_url + "jsonLiveKeywordDataV1.js",
                timeout=10
            )
            response.encoding = 'utf-8'

            # JSON 파싱
            data = response.json()
            rankings = []

            for item in data.get('live_issue_keywords', []):
                rankings.append({
                    'rank': item.get('rank'),
                    'keyword': item.get('keyword'),
                    'search_count': item.get('search_count', 0),
                    'ratio': item.get('ratio', 0),
                    'change': self._determine_change(item.get('ratio')),
                    'source': 'nate',
                    'timestamp': datetime.now()
                })

            return rankings

        except Exception as e:
            logger.error(f"Nate 수집 실패: {e}")
            return []

    def _determine_change(self, ratio: float) -> str:
        """상승/하락/신규 판정"""
        if ratio > 10:
            return "up"
        elif ratio < -10:
            return "down"
        else:
            return "stable"
```

#### **2) NaverDataLabCollector (네이버 데이터랩 - API)**

```python
class NaverDataLabCollector:
    """
    네이버 데이터랩 검색 트렌드 API

    공식 API: https://developers.naver.com/docs/common/datalab/
    Limit: 일 25,000건 (무료)
    """

    def __init__(self, client_id: str, client_secret: str):
        """
        Args:
            client_id (str): 네이버 API ID
            client_secret (str): 네이버 API Secret
        """
        self.client_id = client_id
        self.client_secret = client_secret
        self.base_url = "https://api.naver.com/v1/datalab/search"

    def fetch_trend(self, keyword: str, period_days: int = 7) -> Dict:
        """
        특정 키워드의 검색 트렌드 조회

        Args:
            keyword (str): 검색 키워드
            period_days (int): 조회 기간 (1~60일)

        Returns:
            {
                "keyword": "아이유",
                "ratio": [100, 95, 87, ...],  # 지난 7일간 추이
                "trend": "down",  # "up", "down", "stable"
                "avg_score": 85.3,
                "source": "naver_datalab"
            }
        """
        headers = {
            'X-Naver-Client-Id': self.client_id,
            'X-Naver-Client-Secret': self.client_secret,
            'Content-Type': 'application/json'
        }

        end_date = datetime.now().strftime('%Y-%m-%d')
        start_date = (datetime.now() - timedelta(days=period_days)).strftime('%Y-%m-%d')

        payload = {
            "startDate": start_date,
            "endDate": end_date,
            "timeUnit": "date",
            "keywordGroups": [{"groupName": keyword, "keywords": [keyword]}]
        }

        try:
            response = requests.post(
                self.base_url,
                headers=headers,
                json=payload,
                timeout=10
            )

            if response.status_code != 200:
                logger.error(f"네이버 API 오류: {response.status_code}")
                return None

            data = response.json()
            ratios = data['results'][0]['data']

            return {
                'keyword': keyword,
                'ratio': [int(r['value']) for r in ratios],
                'trend': self._calculate_trend(ratios),
                'avg_score': sum(int(r['value']) for r in ratios) / len(ratios),
                'source': 'naver_datalab',
                'timestamp': datetime.now()
            }

        except Exception as e:
            logger.error(f"네이버 데이터랩 수집 실패: {e}")
            return None

    def _calculate_trend(self, ratios: List[Dict]) -> str:
        """추세 판정 (up/down/stable)"""
        values = [int(r['value']) for r in ratios]
        first_half_avg = sum(values[:len(values)//2]) / (len(values)//2 + 1)
        second_half_avg = sum(values[len(values)//2:]) / (len(values) - len(values)//2)

        diff_ratio = (second_half_avg - first_half_avg) / first_half_avg * 100

        if diff_ratio > 20:
            return "up"
        elif diff_ratio < -20:
            return "down"
        else:
            return "stable"
```

#### **3) DaumRankCollector (다음 - 크롤링)**

```python
class DaumRankCollector:
    """
    다음 실시간 검색어 수집기 (Selenium 기반)

    참고: 다음은 2026년 3월 3일 실검 부활
    Cloudflare 보안 회피 필요
    """

    def __init__(self):
        self.driver = None
        self.base_url = "https://www.daum.net"

    def fetch_rankings(self) -> List[Dict]:
        """
        다음 실시간 검색어 크롤링

        Returns:
            [
                {
                    "rank": 1,
                    "keyword": "뉴진스",
                    "change": "up/down/new",
                    "source": "daum"
                },
                ...
            ]
        """
        try:
            from selenium import webdriver
            from selenium.webdriver.common.by import By
            from selenium.webdriver.support.ui import WebDriverWait
            from selenium.webdriver.support import expected_conditions as EC

            # Chrome 옵션 (Cloudflare 우회)
            options = webdriver.ChromeOptions()
            options.add_argument('--disable-blink-features=AutomationControlled')
            options.add_experimental_option("excludeSwitches", ["enable-automation"])
            options.add_experimental_option('useAutomationExtension', False)
            options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64)')

            self.driver = webdriver.Chrome(options=options)
            self.driver.get(self.base_url)

            # 실시간 검색어 섹션 대기
            wait = WebDriverWait(self.driver, 10)
            rank_items = wait.until(
                EC.presence_of_all_elements_located((
                    By.CSS_SELECTOR, ".rank_item"
                ))
            )

            rankings = []
            for idx, item in enumerate(rank_items[:20], 1):
                keyword = item.find_element(By.CSS_SELECTOR, ".rank_text").text
                change = self._get_change_arrow(item)

                rankings.append({
                    'rank': idx,
                    'keyword': keyword,
                    'change': change,
                    'source': 'daum',
                    'timestamp': datetime.now()
                })

            return rankings

        except Exception as e:
            logger.error(f"다음 크롤링 실패: {e}")
            return []

        finally:
            if self.driver:
                self.driver.quit()

    def _get_change_arrow(self, element) -> str:
        """상승/하락 화살표 판정"""
        try:
            arrow_class = element.find_element(By.CSS_SELECTOR, ".rank_arrow").get_attribute("class")
            if "up" in arrow_class:
                return "up"
            elif "down" in arrow_class:
                return "down"
            else:
                return "new"
        except:
            return "stable"
```

#### **4) SignalBzCollector, GoogleTrendsCollector, ZumRankCollector**

(상세 코드는 기존 v3 설계서의 섹션 3.2 참고 - 동일하게 구현)

### 4.3 RealTimeRankCollector 통합 클래스

```python
class RealTimeRankCollector:
    """
    실시간 검색순위 통합 수집기

    6개 포털의 검색어를 병렬로 수집하고 통합 순위 생성
    """

    def __init__(self, db_path: str, naver_client_id: str = None,
                 naver_client_secret: str = None):
        self.db_path = db_path
        self.nate_collector = NateRankCollector()
        self.naver_collector = NaverDataLabCollector(naver_client_id, naver_client_secret)
        self.daum_collector = DaumRankCollector()
        self.signal_collector = SignalBzCollector()
        self.google_collector = GoogleTrendsCollector()
        self.zum_collector = ZumRankCollector()

    def collect_all(self) -> Dict[str, List[Dict]]:
        """
        모든 포털에서 검색어 수집 (병렬 처리)

        Returns:
            {
                "nate": [...],
                "naver_datalab": [...],
                "daum": [...],
                "signal_bz": [...],
                "google_trends": [...],
                "zum": [...]
            }
        """
        import concurrent.futures

        collectors = {
            'nate': self.nate_collector.fetch_rankings,
            'naver_datalab': self._fetch_naver_top_keywords,
            'daum': self.daum_collector.fetch_rankings,
            'signal_bz': self.signal_collector.fetch_rankings,
            'google_trends': self.google_collector.fetch_trending,
            'zum': self.zum_collector.fetch_rankings,
        }

        results = {}

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
            future_to_source = {
                executor.submit(func): source
                for source, func in collectors.items()
            }

            for future in concurrent.futures.as_completed(future_to_source):
                source = future_to_source[future]
                try:
                    results[source] = future.result()
                except Exception as e:
                    logger.error(f"{source} 수집 실패: {e}")
                    results[source] = []

        return results

    def _fetch_naver_top_keywords(self) -> List[Dict]:
        """네이버 데이터랩에서 상위 키워드 추출"""
        top_keywords = ['뉴진스', '아이유', '방탄소년단', '롯데', '삼성']

        results = []
        for idx, keyword in enumerate(top_keywords, 1):
            trend = self.naver_collector.fetch_trend(keyword)
            if trend:
                trend['rank'] = idx
                results.append(trend)

        return results

    def merge_rankings(self, all_rankings: Dict[str, List[Dict]]) -> List[Dict]:
        """
        6개 포털의 순위를 통합하여 최종 순위 생성

        가중치: 네이트(0.3), 네이버(0.3), 다음(0.15), Signal(0.1), Google(0.1), ZUM(0.05)

        Args:
            all_rankings (Dict): collect_all()의 반환값

        Returns:
            [
                {
                    "keyword": "아이유",
                    "final_rank": 1,
                    "score": 85.3,
                    "appearances": 6,  # 출현 포털 수
                    "detail": {
                        "nate": 2,
                        "naver": 1,
                        "daum": 3,
                        "signal_bz": 1,
                        "google_trends": 2,
                        "zum": 1
                    },
                    "timestamp": datetime.now()
                },
                ...
            ]
        """

        weights = {
            'nate': 0.30,
            'naver_datalab': 0.30,
            'daum': 0.15,
            'signal_bz': 0.10,
            'google_trends': 0.10,
            'zum': 0.05
        }

        keyword_scores = {}
        keyword_details = {}

        for source, rankings in all_rankings.items():
            for item in rankings:
                keyword = item.get('keyword', item.get('name', ''))
                rank = item.get('rank', 999)

                score = max(0, 20 - rank) * weights.get(source, 0)

                if keyword not in keyword_scores:
                    keyword_scores[keyword] = 0
                    keyword_details[keyword] = {}

                keyword_scores[keyword] += score
                keyword_details[keyword][source] = rank

        merged = []
        for rank, (keyword, score) in enumerate(
            sorted(keyword_scores.items(), key=lambda x: x[1], reverse=True),
            1
        ):
            appearances = len([v for v in keyword_details[keyword].values() if v <= 20])

            merged.append({
                'keyword': keyword,
                'final_rank': rank,
                'score': round(score, 2),
                'appearances': appearances,
                'detail': keyword_details[keyword],
                'timestamp': datetime.now()
            })

        return merged[:100]

    def save_to_db(self, merged_rankings: List[Dict]) -> bool:
        """통합 순위를 DB에 저장"""
        try:
            import sqlite3

            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()

            cursor.execute('''
                INSERT INTO realtime_rankings
                (keyword, final_rank, score, appearances, detail, timestamp)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', [
                (item['keyword'], item['final_rank'], item['score'],
                 item['appearances'], json.dumps(item['detail']),
                 item['timestamp'])
                for item in merged_rankings
            ])

            conn.commit()
            conn.close()

            return True

        except Exception as e:
            logger.error(f"DB 저장 실패: {e}")
            return False

    def run_continuous(self, interval_seconds: int = 3600):
        """지정된 간격으로 계속 수집 (백그라운드)"""
        import time

        while True:
            logger.info("실시간 검색순위 수집 시작")

            try:
                all_rankings = self.collect_all()
                merged = self.merge_rankings(all_rankings)
                self.save_to_db(merged)

                logger.info(f"수집 완료: {len(merged)}개 키워드")

            except Exception as e:
                logger.error(f"수집 중 오류: {e}")

            time.sleep(interval_seconds)
```

---

## 5. 커뮤니티 수집 모듈

### 5.1 더쿠 스퀨어 (TheQoo) - 핵심

```python
class TheQooCommunityCollector:
    """
    더쿠 스퀨어 실시간 수집기

    URL: https://www.theqoo.net/square
    플랫폼: XE 기반
    특징: Cloudflare 보안 필요
    """

    def __init__(self):
        self.base_url = "https://www.theqoo.net"
        import cloudscraper
        self.scraper = cloudscraper.create_scraper()

    def fetch_realtime_posts(self, limit: int = 50) -> List[Dict]:
        """
        실시간 게시글 수집

        Returns:
            [
                {
                    "post_id": "12345",
                    "title": "...",
                    "author": "...",
                    "views": 1234,
                    "comments": 567,
                    "likes": 89,
                    "content_preview": "...",
                    "posted_at": datetime,
                    "category": "entertainment/social",
                    "sentiment": "positive/negative/neutral"
                },
                ...
            ]
        """
        try:
            from bs4 import BeautifulSoup

            response = self.scraper.get(
                f"{self.base_url}/square",
                timeout=15
            )
            response.encoding = 'utf-8'

            soup = BeautifulSoup(response.content, 'html.parser')

            posts = []
            for item in soup.select('.list_item')[:limit]:
                try:
                    post_id = item.get('data-id')
                    title = item.select_one('.title').text.strip()
                    author = item.select_one('.author').text.strip()
                    views = int(item.select_one('.view_count').text.strip())
                    comments = int(item.select_one('.comment_count').text.strip())
                    likes = int(item.select_one('.like_count').text.strip())

                    posts.append({
                        'post_id': post_id,
                        'title': title,
                        'author': author,
                        'views': views,
                        'comments': comments,
                        'likes': likes,
                        'content_preview': title[:100],
                        'posted_at': datetime.now(),
                        'platform': 'theqoo',
                        'url': f"{self.base_url}/square/{post_id}"
                    })
                except:
                    continue

            return posts

        except Exception as e:
            logger.error(f"더쿠 수집 실패: {e}")
            return []

    def fetch_post_details(self, post_id: str) -> Dict:
        """특정 게시글 상세 정보 수집 (댓글 포함)"""
        try:
            from bs4 import BeautifulSoup

            response = self.scraper.get(
                f"{self.base_url}/square/{post_id}",
                timeout=15
            )
            response.encoding = 'utf-8'

            soup = BeautifulSoup(response.content, 'html.parser')

            title = soup.select_one('.title').text.strip()
            content = soup.select_one('.content').text.strip()
            author = soup.select_one('.author').text.strip()

            comments = []
            for comment_item in soup.select('.comment_item')[:100]:
                try:
                    comment_author = comment_item.select_one('.comment_author').text.strip()
                    comment_text = comment_item.select_one('.comment_text').text.strip()
                    comment_likes = int(
                        comment_item.select_one('.comment_likes').text.strip()
                    )

                    comments.append({
                        'author': comment_author,
                        'content': comment_text,
                        'likes': comment_likes,
                        'timestamp': datetime.now()
                    })
                except:
                    continue

            return {
                'post_id': post_id,
                'title': title,
                'content': content,
                'author': author,
                'comments': comments
            }

        except Exception as e:
            logger.error(f"더쿠 상세 수집 실패: {e}")
            return None
```

### 5.2 에펨(EF) / 디시인사이드

(기존 v3 설계서 섹션 4.2 참고 - 동일하게 구현)

---

## 6. 키워드 언급률/확인율 모듈

### 6.1 언급률 추적 (MentionTracker)

```python
class MentionTracker:
    """
    전체 수집 데이터에서 특정 키워드의 언급 비율 계산

    예: "아이유"가 전체 1000개 기사 중 150개에서 언급됨 → 15%
    """

    def __init__(self, db_path: str):
        self.db_path = db_path

    def calculate_mention_rate(self, keyword: str,
                               time_period: str = "24h") -> Dict:
        """
        키워드 언급률 계산

        Args:
            keyword (str): 추적할 키워드
            time_period (str): "1h", "6h", "24h", "7d"

        Returns:
            {
                "keyword": "아이유",
                "mention_rate": 15.5,  # %
                "total_articles": 1000,
                "mention_count": 155,
                "sources": {
                    "nate_news": 45,
                    "theqoo": 60,
                    "dcinsdie": 35,
                    "daum_cafe": 15
                },
                "trend": "up/down/stable",
                "timestamp": datetime
            }
        """
        try:
            import sqlite3

            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()

            time_condition = self._get_time_condition(time_period)

            cursor.execute(f'''
                SELECT COUNT(*) FROM articles WHERE {time_condition}
            ''')
            total = cursor.fetchone()[0]

            cursor.execute(f'''
                SELECT COUNT(*) FROM articles
                WHERE (title LIKE ? OR content LIKE ?) AND {time_condition}
            ''', (f'%{keyword}%', f'%{keyword}%'))
            mention_count = cursor.fetchone()[0]

            cursor.execute(f'''
                SELECT source, COUNT(*) FROM articles
                WHERE (title LIKE ? OR content LIKE ?) AND {time_condition}
                GROUP BY source
            ''', (f'%{keyword}%', f'%{keyword}%'))

            source_breakdown = {row[0]: row[1] for row in cursor.fetchall()}

            conn.close()

            trend = self._calculate_trend(keyword, time_period)

            return {
                'keyword': keyword,
                'mention_rate': round(mention_count / total * 100, 2) if total > 0 else 0,
                'total_articles': total,
                'mention_count': mention_count,
                'sources': source_breakdown,
                'trend': trend,
                'timestamp': datetime.now()
            }

        except Exception as e:
            logger.error(f"언급률 계산 실패: {e}")
            return None

    def _get_time_condition(self, time_period: str) -> str:
        """시간 범위 SQL 조건"""
        if time_period == "1h":
            return "datetime(created_at) >= datetime('now', '-1 hour')"
        elif time_period == "6h":
            return "datetime(created_at) >= datetime('now', '-6 hours')"
        elif time_period == "24h":
            return "datetime(created_at) >= datetime('now', '-1 day')"
        elif time_period == "7d":
            return "datetime(created_at) >= datetime('now', '-7 days')"
        else:
            return "1=1"

    def _calculate_trend(self, keyword: str, time_period: str) -> str:
        """추세 판정"""
        return "stable"
```

### 6.2 확인율 추적 (FactChecker)

```python
class FactChecker:
    """
    뉴스의 신뢰도/확인율 계산

    신뢰도 분류:
    - Verified (100%): 공식 발표/보도자료
    - Confirmed (70~99%): 언론사 보도/기자회견
    - Reported (40~69%): 복수 언론사 보도
    - Rumor (20~39%): 커뮤니티 추측/미확인
    - Unverified (<20%): 루머/추측만 존재
    """

    def __init__(self, db_path: str):
        self.db_path = db_path

    def calculate_credibility(self, keyword: str,
                              time_period: str = "24h") -> Dict:
        """
        키워드 관련 정보의 신뢰도/확인율 계산

        Args:
            keyword (str): 추적할 키워드
            time_period (str): "24h", "7d"

        Returns:
            {
                "keyword": "아이유",
                "credibility": {
                    "overall_score": 72.5,  # 0~100
                    "level": "confirmed",  # verified/confirmed/reported/rumor
                    "breakdown": {
                        "verified": 30,      # %
                        "confirmed": 45,
                        "reported": 20,
                        "rumor": 5,
                        "unverified": 0
                    }
                },
                "recommendation": "기사 가능 (70% 이상)",
                "timestamp": datetime
            }
        """
        try:
            import sqlite3

            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()

            time_condition = self._get_time_condition(time_period)

            cursor.execute(f'''
                SELECT credibility_level, COUNT(*) FROM articles
                WHERE (title LIKE ? OR content LIKE ?) AND {time_condition}
                GROUP BY credibility_level
            ''', (f'%{keyword}%', f'%{keyword}%'))

            breakdown = {}
            total = 0
            for level, count in cursor.fetchall():
                breakdown[level] = count
                total += count

            weights = {
                'verified': 100,
                'confirmed': 80,
                'reported': 60,
                'rumor': 30,
                'unverified': 10
            }

            weighted_sum = sum(
                breakdown.get(level, 0) * weight
                for level, weight in weights.items()
            )

            overall_score = weighted_sum / total if total > 0 else 0

            if overall_score >= 70:
                level = "confirmed"
                recommendation = "기사 가능 (확인율 70% 이상)"
            elif overall_score >= 40:
                level = "reported"
                recommendation = "추가 확인 필요 (확인율 40~70%)"
            else:
                level = "rumor"
                recommendation = "보도 보류 (확인율 40% 미만)"

            return {
                'keyword': keyword,
                'credibility': {
                    'overall_score': round(overall_score, 1),
                    'level': level,
                    'breakdown': {
                        k: round(breakdown.get(k, 0) / total * 100, 1) if total > 0 else 0
                        for k in ['verified', 'confirmed', 'reported', 'rumor', 'unverified']
                    }
                },
                'recommendation': recommendation,
                'timestamp': datetime.now()
            }

        except Exception as e:
            logger.error(f"신뢰도 계산 실패: {e}")
            return None

    def classify_source(self, source: str) -> str:
        """뉴스 소스를 신뢰도별로 분류"""
        verified_sources = ['공식발표', '보도자료', '경찰청', '검찰청', '언론사']
        confirmed_sources = ['연합뉴스', 'YTN', 'JTBC', 'KBS', 'MBC', '뉴스1']
        reported_sources = ['네이트뉴스', '다음뉴스', '오마이뉴스']
        rumor_sources = ['theqoo', 'dcinsdie', 'twitter', 'twitter_kr']

        if any(s in source.lower() for s in verified_sources):
            return 'verified'
        elif any(s in source.lower() for s in confirmed_sources):
            return 'confirmed'
        elif any(s in source.lower() for s in reported_sources):
            return 'reported'
        elif any(s in source.lower() for s in rumor_sources):
            return 'rumor'
        else:
            return 'unverified'

    def _get_time_condition(self, time_period: str) -> str:
        """시간 범위 SQL 조건"""
        if time_period == "24h":
            return "datetime(created_at) >= datetime('now', '-1 day')"
        elif time_period == "7d":
            return "datetime(created_at) >= datetime('now', '-7 days')"
        else:
            return "1=1"
```

### 6.3 기자용 판단 가이드

```
┌─────────────────────────────────────────────────────────┐
│           기자용 신뢰도 기반 보도 가이드                  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ 확인율 70% 이상  → ✓ 기사 가능                           │
│  - 공식 발표 포함                                        │
│  - 복수 언론사 보도                                      │
│  - 기자회견/성명서 있음                                  │
│                                                         │
│ 확인율 40~70%   → △ 추가 확인 필요                       │
│  - 출처 불명확                                          │
│  - 커뮤니티 추측 많음                                    │
│  - 공식 입장 아직 없음                                   │
│  - 액션: 직접 취재/연락 필요                             │
│                                                         │
│ 확인율 40% 미만  → ✗ 보도 보류                           │
│  - 루머/추측만 존재                                      │
│  - 검증 불가능                                          │
│  - 공식 입장 없음                                        │
│  - 액션: 더 많은 정보 수집 후 재검토                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 7. 실시간 새글/조회상위 분류

(기존 v3 설계서 섹션 6 참고 - 동일하게 구현)

---

## 8. 자동 급상승 이슈 감지

(기존 v3 설계서 섹션 7 참고 - 동일하게 구현)

---

## 9. 기술 스택 (전체 0원)

### 9.1 백엔드

| 기술 | 목적 | 비용 |
|------|------|------|
| Python 3.10+ | 메인 언어 | 무료 |
| requests | HTTP 요청 | 무료 |
| BeautifulSoup4 | HTML 크롤링 | 무료 |
| Selenium | 동적 크롤링 | 무료 |
| cloudscraper | Cloudflare 우회 | 무료 |
| sqlite3 | 데이터베이스 | 무료 |
| schedule | 작업 스케줄링 | 무료 |
| APScheduler | 고급 스케줄링 | 무료 |

### 9.2 데이터 분석/AI

| 기술 | 목적 | 비용 |
|------|------|------|
| KoBERT | 감성 분석 (한국어) | 무료 |
| transformers | 토큰화, 감정분석 | 무료 |
| konlpy | 형태소 분석 | 무료 |
| scikit-learn | 머신러닝 | 무료 |
| TextBlob | 경량 감성분석 | 무료 |

### 9.3 생성형 AI

| 기술 | 목적 | 비용 | 배포 시 |
|------|------|------|---------|
| Ollama | 로컬 LLM 실행 | 무료 | 미사용 (템플릿 기반 대체) |
| mistral-7b | 기사 생성 모델 | 무료 | 미사용 |

### 9.4 웹 대시보드

| 기술 | 목적 | 비용 |
|------|------|------|
| Streamlit | 웹 UI 구축 | 무료 (Cloud 포함) |
| plotly | 데이터 시각화 | 무료 |
| pandas | 데이터 처리 | 무료 |

### 9.5 알림

| 기술 | 목적 | 비용 |
|------|------|------|
| python-telegram-bot | Telegram 알림 | 무료 |

### 9.6 검색 트렌드

| 기술 | 목적 | 비용 |
|------|------|------|
| pytrends | Google Trends API | 무료 |
| naver-api | 네이버 데이터랩 | 무료 (일 25K) |

---

## 10. 폴더 구조

```
celeb-pulse-final/
│
├── config/
│  ├── __init__.py
│  ├── settings.py          # 설정 로드
│  └── .env                 # 환경변수 (API 키 등)
│
├── collectors/             # 데이터 수집
│  ├── __init__.py
│  ├── base_collector.py    # 추상 클래스
│  ├── nate_news.py         # 네이트 뉴스
│  ├── nate_comments.py     # 네이트 댓글
│  ├── realtime_rank.py     # 실시간 검색순위 통합
│  │  ├── nate_rank.py      # 네이트
│  │  ├── naver_datalab.py  # 네이버 데이터랩
│  │  ├── daum_rank.py      # 다음
│  │  ├── signal_bz.py      # Signal.bz
│  │  ├── google_trends.py  # Google Trends
│  │  ├── zum_rank.py       # ZUM
│  │  └── merger.py         # 통합 순위 생성
│  ├── community/
│  │  ├── theqoo.py         # 더쿠 스퀨어
│  │  ├── efm.py            # 에펨
│  │  └── dcinside.py       # 디시인사이드
│  └── scheduler.py         # 자동 수집 스케줄
│
├── analyzers/              # 분석
│  ├── __init__.py
│  ├── sentiment.py         # KoBERT 감성분석
│  ├── mention_tracker.py   # 언급률 추적
│  ├── fact_checker.py      # 확인율/신뢰도
│  ├── trend_detector.py    # 급상승 이슈 감지
│  ├── keyword_classifier.py # 카테고리 분류
│  └── realtime_classifier.py # 실시간 새글/조회상위
│
├── generators/
│  ├── __init__.py
│  ├── article_generator.py # 기사 생성 (템플릿 기반)
│  └── templates/
│     ├── news_template.txt
│     └── analysis_template.txt
│
├── database/
│  ├── __init__.py
│  ├── db_init.py           # DB 초기화
│  ├── models.py            # ORM 모델
│  └── schema.sql           # DB 스키마
│
├── ui/
│  ├── __init__.py
│  ├── dashboard.py         # Streamlit 메인 대시보드
│  ├── pages/
│  │  ├── rankings.py       # 검색순위 페이지
│  │  ├── keywords.py       # 키워드 추적 페이지
│  │  ├── community.py      # 커뮤니티 분석
│  │  └── settings.py       # 설정 페이지
│  └── components/
│     ├── charts.py
│     └── tables.py
│
├── notifications/
│  ├── __init__.py
│  └── telegram.py          # Telegram 알림
│
├── utils/
│  ├── __init__.py
│  ├── logger.py            # 로깅
│  ├── validators.py        # 데이터 검증
│  └── helpers.py           # 유틸 함수
│
├── tests/
│  ├── __init__.py
│  ├── test_collectors.py
│  ├── test_analyzers.py
│  └── test_generators.py
│
├── static/                 # 브랜딩 이미지
│  ├── icon-512.png
│  ├── icon-192.png
│  ├── favicon-64.png
│  ├── favicon-32.png
│  └── icon.svg
│
├── .streamlit/
│  └── config.toml          # Streamlit 설정
│
├── main.py                 # 메인 실행
├── requirements.txt        # 의존성
├── .env.example            # 환경변수 예시
├── .gitignore
├── README.md
└── setup.py                # 패키지 설정
```

---

## 11. DB 스키마

```sql
-- 실시간 검색순위
CREATE TABLE realtime_rankings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    final_rank INTEGER,
    score REAL,
    appearances INTEGER,
    detail TEXT,          -- JSON
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_realtime_rankings_timestamp ON realtime_rankings(timestamp);
CREATE INDEX idx_realtime_rankings_keyword ON realtime_rankings(keyword);

-- 키워드 언급률
CREATE TABLE keyword_mentions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    mention_rate REAL,
    total_articles INTEGER,
    mention_count INTEGER,
    sources TEXT,  -- JSON
    trend TEXT,
    time_period TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_keyword_mentions_keyword ON keyword_mentions(keyword);
CREATE INDEX idx_keyword_mentions_timestamp ON keyword_mentions(timestamp);

-- 신뢰도/확인율
CREATE TABLE credibility_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    overall_score REAL,
    level TEXT,
    verified_pct REAL,
    confirmed_pct REAL,
    reported_pct REAL,
    rumor_pct REAL,
    recommendation TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_credibility_scores_keyword ON credibility_scores(keyword);

-- 기사
CREATE TABLE articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT,
    url TEXT UNIQUE,
    source TEXT,
    category TEXT,
    credibility_level TEXT,
    likes INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    collected_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 기사 댓글
CREATE TABLE article_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER,
    author TEXT,
    content TEXT,
    sentiment_score REAL,
    likes INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(article_id) REFERENCES articles(id)
);

-- 커뮤니티 게시글
CREATE TABLE community_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id TEXT,
    platform TEXT,
    title TEXT NOT NULL,
    content TEXT,
    author TEXT,
    url TEXT UNIQUE,
    views INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    sentiment TEXT,
    posted_at DATETIME,
    collected_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_community_posts_platform ON community_posts(platform);
CREATE INDEX idx_community_posts_timestamp ON community_posts(posted_at);
```

---

## 12. requirements.txt (표준 버전 + Streamlit Cloud용)

```
# Web Crawling
requests==2.31.0
beautifulsoup4==4.12.2
selenium==4.15.2
cloudscraper==1.2.71
lxml==4.9.3

# Database
# sqlite3 (내장)

# Data Processing
pandas==2.1.3
numpy==1.26.2

# NLP/AI (표준)
transformers==4.35.2
torch==2.1.1
kobert-tokenizer==0.5.2
KoBERT==0.2.0
konlpy==0.6.0
scikit-learn==1.3.2
textblob==0.17.1

# Trends
pytrends==4.9.2

# Scheduling
schedule==1.2.0
APScheduler==3.10.4

# Web UI
streamlit==1.29.0
streamlit-aggrid==0.6.1
plotly==5.18.0

# Notifications
python-telegram-bot==20.3

# Utilities
python-dotenv==1.0.0
PyYAML==6.0.1
loguru==0.7.2
pydantic==2.5.0

# Development (선택)
pytest==7.4.3
black==23.12.0
flake8==6.1.0
```

**Streamlit Cloud 제약 사항:**
- KoBERT는 RAM 1GB 제한으로 미작동 → TextBlob + 한국어 감성 사전으로 대체
- Ollama는 서버 실행 불가 → 기사는 간단한 템플릿 기반 생성으로 대체
- Playwright/Selenium은 일부 기능만 작동 → requests + BeautifulSoup만 사용

---

## 13. 무료 API 키 설정

### .env 파일 구성

```env
# Naver Data Lab API
NAVER_CLIENT_ID=your_client_id
NAVER_CLIENT_SECRET=your_client_secret

# Telegram Bot (선택사항)
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id

# DB
DATABASE_PATH=./data/celeb_pulse.db

# Logging
LOG_LEVEL=INFO
LOG_FILE=./logs/celeb_pulse.log

# Scheduler
COLLECTION_INTERVAL=3600  # 1시간
ANALYSIS_INTERVAL=1800    # 30분

# Streamlit
STREAMLIT_SERVER_PORT=8501
STREAMLIT_SERVER_ADDRESS=localhost

# Ollama (로컬 개발용)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=mistral
```

**획득 방법 (모두 무료):**
1. 네이버 데이터랩 API: https://developers.naver.com/
2. Telegram Bot Token: @BotFather (Telegram)
3. 나머지는 외부 API 불필요

---

## 14. 배포 전략

### 14.1 배포 방식: Streamlit Cloud (무료)

```
사용자: 2명 (기자 본인 + 동료 1명)
배포: Streamlit Cloud (자동 배포, 무료 티어)
도메인: celeb-pulse.streamlit.app (자동 생성)
접속: 브라우저 링크 공유 (설치 불필요)
```

### 14.2 배포 절차

1. **GitHub 레포지토리 생성 (비공개)**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: CelebPulse FINAL setup"
   git remote add origin https://github.com/username/celeb-pulse.git
   git push -u origin main
   ```

2. **GitHub에 푸시할 파일 구조**
   ```
   celeb-pulse/
   ├── config/
   ├── collectors/
   ├── analyzers/
   ├── ui/
   ├── database/
   ├── static/
   ├── .streamlit/config.toml
   ├── dashboard.py            # Streamlit 메인 진입점
   ├── requirements.txt
   ├── .env.example
   ├── .gitignore
   ├── README.md
   └── setup.py
   ```

3. **Streamlit Cloud 연결**
   - streamlit.io/cloud에 접속
   - GitHub 계정으로 로그인
   - "New app" → 레포지토리 선택
   - Main file: `dashboard.py`
   - 자동 배포 완료 → 링크 생성

4. **자동 배포 완료**
   - 도메인: `celeb-pulse.streamlit.app`
   - 링크를 동료와 공유 (접속만으로 사용 가능)

### 14.3 Streamlit Cloud 설정 파일

**.streamlit/config.toml:**
```toml
[server]
headless = true
port = 8501
runOnSave = true

[client]
showErrorDetails = false
toolbarMode = "minimal"

[logger]
level = "info"

[theme]
primaryColor = "#6366f1"
backgroundColor = "#f8fafc"
secondaryBackgroundColor = "#ffffff"
textColor = "#1e293b"
font = "sans serif"
```

### 14.4 Streamlit Cloud Secrets 설정

Streamlit Cloud의 "Secrets" 메뉴에서 다음 환경변수 입력:

```
NAVER_CLIENT_ID = "your_client_id"
NAVER_CLIENT_SECRET = "your_client_secret"
TELEGRAM_BOT_TOKEN = "your_bot_token"
TELEGRAM_CHAT_ID = "your_chat_id"
```

### 14.5 배포 시 주의사항

**Streamlit Cloud 무료 티어 제약:**

| 항목 | 제약 | 대응 방안 |
|------|------|---------|
| **RAM** | 1GB | KoBERT 제거 → TextBlob 사용 |
| **CPU** | 공유 | GPU 의존 코드 제거 |
| **저장소** | 1GB | SQLite DB 크기 관리 |
| **비활성** | 30분 후 슬립 | 접속하면 자동 깨어남 |
| **Runtime** | 최대 24시간 | 배포 후 다시 시작 |

**권장 배포 전 체크리스트:**

- [ ] `.env` 파일은 `.gitignore`에 포함 (민감한 정보 보호)
- [ ] `requirements.txt`에서 불필요한 패키지 제거
- [ ] KoBERT 모델 제거 (TextBlob로 대체)
- [ ] Ollama/Selenium 의존성 최소화
- [ ] SQLite DB 초기화 (크기 최소화)
- [ ] 로그 파일 생성 최소화
- [ ] 정적 파일(아이콘)은 `static/` 폴더에 배치

### 14.6 배포용 requirements.txt (경량화)

```
requests==2.31.0
beautifulsoup4==4.12.2
cloudscraper==1.2.71
pandas==2.1.3
numpy==1.26.2
textblob==0.17.1
pytrends==4.9.2
APScheduler==3.10.4
streamlit==1.29.0
streamlit-aggrid==0.6.1
plotly==5.18.0
python-telegram-bot==20.3
python-dotenv==1.0.0
loguru==0.7.2
pydantic==2.5.0
```

**제거된 패키지:**
- `torch`, `transformers`, `KoBERT`, `kobert-tokenizer` (메모리 초과)
- `selenium` (배포 환경 미지원, 크롤링은 requests + BeautifulSoup 대체)
- `Ollama`, 생성형 AI (템플릿 기반 생성으로 대체)

### 14.7 배포 후 운영

**동료와 접속 방식:**
1. 배포 완료 후 링크 공유: `https://celeb-pulse.streamlit.app`
2. 동료는 브라우저에서 바로 접속 (설치 불필요)
3. 데이터는 Streamlit Cloud 백엔드의 SQLite DB에 저장
4. 수집 스케줄은 GitHub Actions 또는 외부 크론 서비스로 자동화 가능

---

## 15. Claude Code Phase별 구현 가이드

### Phase 1: 프로젝트 세팅 + 네이트 뉴스/댓글 (3~4일)

**Claude Code 프롬프트:**

```
당신은 Python 뉴스 수집 엔지니어입니다.

아래 사양에 맞게 CelebPulse FINAL Phase 1을 구현해주세요:

[요구사항]
1. 폴더 구조 생성
   - 구조: 설계서의 "폴더 구조" 섹션 참고
   - config/, collectors/, database/, utils/, static/ 생성

2. 데이터베이스 초기화 (database/db_init.py)
   - sqlite3 기반
   - articles, article_comments 테이블 생성
   - 인덱스 추가

3. 네이트 뉴스 크롤러 (collectors/nate_news.py)
   - 클래스: NateNewsCollector
   - 메서드:
     * fetch_articles(category="entertainment") -> List[Dict]
     * parse_article(url) -> Dict
   - 반환 형식:
     {
       "title": "...",
       "content": "...",
       "url": "...",
       "source": "nate",
       "category": "entertainment",
       "posted_at": datetime
     }

4. 네이트 댓글 수집기 (collectors/nate_comments.py)
   - 클래스: NateCommentCollector
   - 메서드: fetch_comments(article_url) -> List[Dict]
   - 반환:
     {
       "article_url": "...",
       "author": "...",
       "content": "...",
       "likes": 123,
       "sentiment_score": 0.5
     }

5. 자동 수집 스케줄러 (collectors/scheduler.py)
   - APScheduler 사용
   - 매 1시간: 뉴스 수집
   - 매 30분: 댓글 수집
   - 에러 시 재시도 (최대 3회)

6. 유틸 함수 (utils/)
   - logger.py: 로깅 설정 (loguru)
   - validators.py: 데이터 검증
   - helpers.py: 시간, 문자 정제

7. main.py
   - 프로그램 진입점
   - 스케줄러 시작
   - 에러 처리

[기술 스택]
- requests, BeautifulSoup4
- sqlite3
- APScheduler
- python-dotenv
- loguru

[테스트]
- 네이트 뉴스 10개 수집 ✓
- 댓글 50개 수집 ✓
- DB 저장 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 2: 실시간 검색순위 통합 모듈 (3~4일)

**Claude Code 프롬프트:**

```
당신은 Python 검색트렌드 분석 엔지니어입니다.

Phase 2: 실시간 검색순위 통합 모듈을 구현해주세요.

[요구사항]
1. collectors/realtime_rank/nate_rank.py
   - 클래스: NateRankCollector
   - 메서드: fetch_rankings() -> List[Dict]
   - 엔드포인트: https://www.nate.com/api/jsonLiveKeywordDataV1.js

2. collectors/realtime_rank/naver_datalab.py
   - 클래스: NaverDataLabCollector
   - 메서드: fetch_trend(keyword) -> Dict

3. collectors/realtime_rank/daum_rank.py
   - 클래스: DaumRankCollector
   - 메서드: fetch_rankings() -> List[Dict]

4. collectors/realtime_rank/signal_bz.py
   - 클래스: SignalBzCollector

5. collectors/realtime_rank/google_trends.py
   - 클래스: GoogleTrendsCollector
   - 라이브러리: pytrends

6. collectors/realtime_rank/zum_rank.py
   - 클래스: ZumRankCollector

7. collectors/realtime_rank/merger.py
   - 클래스: RealTimeRankCollector
   - 메서드:
     * collect_all() → 6개 포털 병렬 수집
     * merge_rankings() → 통합 순위 (가중치 적용)
     * save_to_db() → 저장

8. realtime_rankings 테이블 생성 (database/db_init.py)
   - Schema는 설계서 참고

9. 테스트
   - 6개 포털 모두 수집 ✓
   - 통합 순위 생성 ✓
   - 상위 100개 키워드 DB 저장 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 3: 커뮤니티 수집기 (2~3일)

**Claude Code 프롬프트:**

```
당신은 Python 커뮤니티 수집 엔지니어입니다.

Phase 3: 커뮤니티 수집 모듈을 구현해주세요.

[요구사항]
1. collectors/community/theqoo.py
   - 클래스: TheQooCommunityCollector
   - Cloudflare 우회: cloudscraper 사용
   - 메서드:
     * fetch_realtime_posts(limit=50) → List[Dict]
     * fetch_post_details(post_id) → Dict (상세 + 댓글)

2. collectors/community/efm.py
   - 클래스: EFCommunityCollector

3. collectors/community/dcinside.py
   - 클래스: DCInsideCommunityCollector

4. community_posts 테이블 생성
   - 인덱스: platform, posted_at

5. 테스트
   - 더쿠 30개 글 수집 ✓
   - 댓글 100개 수집 ✓
   - 에펨, 디시 각 10개 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 4: 감성분석 + 언급률/확인율 (2~3일)

**Claude Code 프롬프트:**

```
당신은 Python NLP 엔지니어입니다.

Phase 4: 감성분석 + 언급률/확인율 모듈을 구현해주세요.

[요구사항]
1. analyzers/sentiment.py
   - 클래스: SentimentAnalyzer
   - TextBlob 사용 (경량, Streamlit Cloud 호환)
   - 메서드: analyze(text) → Dict (score, label)

2. analyzers/mention_tracker.py
   - 클래스: MentionTracker
   - 메서드: calculate_mention_rate(keyword, time_period) → Dict

3. analyzers/fact_checker.py
   - 클래스: FactChecker
   - 메서드: calculate_credibility(keyword) → Dict

4. 데이터베이스 테이블
   - keyword_mentions, credibility_scores

5. 테스트
   - 기사 100개 감성분석 ✓
   - 언급률 계산 ✓
   - 신뢰도 점수 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 5: Streamlit 대시보드 (3~4일)

**Claude Code 프롬프트:**

```
당신은 Python 웹앱 개발자입니다.

Phase 5: Streamlit 대시보드를 구현해주세요.

[요구사항]
1. ui/dashboard.py (메인)
   - Streamlit 앱
   - 레이아웃:
     * 왼쪽: 사이드바 (필터, 설정)
     * 중앙: 4개 메트릭 카드 (총 검색어, 급상승, 뉴스, 댓글)
     * 하단: 그래프 (시계열, 감성도)

2. ui/pages/rankings.py
   - 실시간 검색순위 (상위 50개)
   - 포털별 비교 테이블
   - streamlit-aggrid 사용

3. ui/pages/keywords.py
   - 키워드 검색/추적
   - 언급률, 확인율, 감성도, 트렌드 표시

4. ui/pages/community.py
   - 커뮤니티 게시글 (더쿠/에펨/디시)
   - 실시간 새글 vs 조회상위

5. 시각화 (plotly)
   - 시계열, 워드클라우드, 분포 차트

6. 아이콘 적용
   - static/ 폴더의 favicon-64.png 사용
   - 색상: #6366f1 (인디고)

7. 테스트
   - Streamlit 앱 실행 ✓
   - 모든 페이지 작동 ✓
   - 라이브 데이터 표시 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 6: 알림 + 자동화 + 급상승 감지 (2~3일)

**Claude Code 프롬프트:**

```
당신은 Python 자동화 엔지니어입니다.

Phase 6: 알림 + 자동화 + 급상승 감지를 구현해주세요.

[요구사항]
1. analyzers/trend_detector.py
   - 클래스: TrendDetector
   - 메서드: detect_surge_issues() → List[Dict]
   - 감지 기준:
     * 검색순위 상위 20 신규/급상승
     * 댓글 3배 이상 폭증
     * 뉴스 2배 이상 폭증
     * 부정 감정 급증

2. notifications/telegram.py
   - 클래스: TelegramNotifier
   - 메서드:
     * notify_surge_issue() → 급상승 알림
     * notify_daily_report() → 일일 리포트

3. trending_issues 테이블
   - 급상승 이슈 추적

4. main.py 수정
   - 메인 루프:
     * 1시간: 실시간 검색순위
     * 30분: 커뮤니티 수집
     * 6시간: 급상승 감지 + 알림
     * 1일: 종합 리포트

5. 테스트
   - 급상승 감지 ✓
   - Telegram 알림 ✓
   - 일일 리포트 ✓

실행 가능한 완전한 코드를 작성해주세요.
```

---

### Phase 7: 배포 + 마무리 (1일)

**Claude Code 프롬프트:**

```
당신은 Python 배포 엔지니어입니다.

CelebPulse FINAL을 Streamlit Cloud에 배포할 수 있도록 준비해주세요.

[요구사항]
1. .streamlit/config.toml 생성
   - 테마 색상: primaryColor #6366f1
   - headless = true

2. requirements.txt 경량화 (배포 환경용)
   - KoBERT 제거 → TextBlob 사용
   - torch/transformers 제거
   - Selenium 필수만 유지 (또는 제거)
   - Streamlit Cloud 호환 패키지만 유지

3. 대체 구현
   - KoBERT 대신: TextBlob + 한국어 감성 사전
   - Ollama 대신: 템플릿 기반 기사 생성
   - Selenium 대신: requests + BeautifulSoup (가능한 범위)

4. static/ 폴더 정리
   - 아이콘 파일 배치 (favicon, icon-192, icon-512 등)
   - 크기 최적화 (각 파일 < 100KB)

5. .gitignore 생성
   - .env (민감 정보)
   - __pycache__/
   - *.pyc
   - data/ (로컬 DB)
   - logs/ (로그 파일)
   - models/ (대형 모델 파일)
   - venv/

6. README.md 작성
   - 프로젝트 소개
   - 설치 방법 (로컬)
   - 배포 방법 (Streamlit Cloud)
   - 기능 설명
   - API 키 설정

7. setup.py 생성
   - 패키지 메타데이터
   - 진입점: main:run_app

8. dashboard.py 최적화
   - Streamlit 메인 진입점
   - 세션 상태 관리
   - 메모리 효율화 (캐싱)

9. 최종 테스트
   - 로컬 실행: streamlit run dashboard.py ✓
   - 메모리 사용: < 1GB ✓
   - 배포 시뮬레이션: 모든 기능 작동 ✓

10. GitHub 준비
    - git init, add, commit
    - GitHub 리모트 설정
    - push 준비 완료

[기술 스택]
- streamlit
- textblob (경량 감성분석)
- requests + BeautifulSoup (크롤링)
- sqlite3 (로컬 DB)

실행 가능한 완전한 코드를 작성해주세요.
```

---

## 16. 예상 개발 일정

| Phase | 내용 | 기간 | 누적 |
|-------|------|------|------|
| 1 | 프로젝트 세팅 + 네이트 | 3~4일 | 3~4일 |
| 2 | 실시간 검색순위 통합 | 3~4일 | 6~8일 |
| 3 | 커뮤니티 수집기 | 2~3일 | 8~11일 |
| 4 | 감성분석 + 언급률/확인율 | 2~3일 | 10~14일 |
| 5 | Streamlit 대시보드 | 3~4일 | 13~18일 |
| 6 | 알림 + 자동화 | 2~3일 | 15~21일 |
| 7 | 배포 + 마무리 | 1일 | 16~22일 |

**전체 예상 기간**: **9~15일** (집중 개발 시 9~10일, 여유있게 15일)

---

## 17. 구현 시 주의사항

### 보안/안정성
1. **API 키**: .env 파일로 관리 (git에서 제외)
2. **User-Agent**: 크롤링 차단 우회용 설정
3. **Rate Limiting**: 각 포털별 요청 딜레이 (1~3초)
4. **에러 처리**: try-except로 예외 처리 및 자동 재시도
5. **로깅**: 모든 과정 상세 기록 (loguru)

### 성능
1. **병렬 처리**: ThreadPoolExecutor로 6개 포털 동시 수집
2. **배치 처리**: 감성분석 배치 (메모리 효율)
3. **DB 인덱싱**: 자주 조회하는 컬럼에 인덱스
4. **캐싱**: 1시간 내 중복 요청 캐싱

### Streamlit Cloud 최적화
1. **메모리**: 1GB 제약 → 불필요한 모델/패키지 제거
2. **런타임**: 최대 24시간 → 배포 후 재시작
3. **비활성**: 30분 후 슬립 → 접속하면 자동 깨어남
4. **저장소**: 1GB 제약 → DB 크기 관리

### 유지보수
1. **로깅**: loguru 구조화된 로그
2. **테스트**: 각 Phase마다 단위 테스트
3. **문서화**: 코드 주석 + README
4. **버전 관리**: git 단계별 커밋

---

## 18. 라이선스 및 법적 고려사항

- 모든 크롤링은 각 사이트의 robots.txt 및 이용약관 준수
- 수집한 데이터는 개인/연구 목적으로만 사용
- 상업적 사용 금지

---

## 부록: 주요 용어 정의

| 용어 | 정의 |
|------|------|
| 언급률(%) | 전체 기사/댓글 중 특정 키워드가 포함된 비율 |
| 확인율(%) | 검증된 정보(공식 발표)의 비율 |
| 급상승 | 검색순위/댓글/뉴스가 단기간에 폭증 |
| 신뢰도 | 정보의 신뢰성 점수 (verified/confirmed/reported/rumor) |
| 감성도 | 기사/댓글의 긍정/부정 정도 (-1 ~ 1) |

---

**설계서 완성**: 이 최종 설계서는 Claude Code에서 Phase 1부터 Phase 7까지 구현 가능한 상세 설계서입니다.

각 Phase의 프롬프트를 Claude Code에 입력하면 완전한 Python 프로젝트가 생성되고, Phase 7 완료 후 Streamlit Cloud에 자동 배포됩니다. 동료는 브라우저 링크만으로 접속하여 사용할 수 있습니다.
