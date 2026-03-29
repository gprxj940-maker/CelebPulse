import { useState } from "react";

// ===== RISK DATA =====
const RISK_CATEGORIES = [
  {
    id: "scraping",
    icon: "🕷️",
    name: "크롤링/스크래핑 문제",
    color: "red",
    severity: "치명적",
    probability: 95,
    description: "가장 높은 확률로 마주칠 문제. 대부분의 플랫폼이 자동 수집을 적극 차단함.",
    problems: [
      {
        title: "IP 차단 (디시인사이드, 에펨코리아)",
        severity: "high",
        when: "운영 시작 수 시간~수 일 내",
        detail: "반복 요청이 감지되면 IP가 즉시 차단됩니다. 디시인사이드는 특히 공격적으로 차단하며, 한번 차단되면 해당 IP로는 접근 자체가 불가합니다.",
        simulation: {
          request: "GET https://gall.dcinside.com/board/lists/?id=entertainer&keyword=아이유",
          response: "HTTP 403 Forbidden\n\n{\n  \"error\": \"Access Denied\",\n  \"message\": \"비정상적인 접근이 감지되었습니다.\"\n}",
          log: "[ERROR] 14:23:15 - dcinside collector BLOCKED\n[WARN]  IP 203.xxx.xxx.xx permanently banned\n[ERROR] 수집 실패: 0/50 게시글"
        },
        solution: "프록시 로테이션 + 요청 간격 랜덤화 (3~8초)\n→ 월 비용 발생 (프록시 서비스 $30~100/월)\n→ 그래도 완벽한 해결은 아님",
        cost: "프록시 서비스 월 3~10만원"
      },
      {
        title: "Cloudflare 봇 감지 (더쿠, 에펨코리아)",
        severity: "high",
        when: "첫 접속 시도부터",
        detail: "더쿠와 에펨코리아는 Cloudflare로 보호됩니다. 2025년 도입된 AI Labyrinth 기능이 봇을 가짜 페이지 미로로 유도하며, CAPTCHA 챌린지도 자주 발생합니다.",
        simulation: {
          request: "GET https://theqoo.net/hot",
          response: "HTTP 503 Service Temporarily Unavailable\n\n<!DOCTYPE html>\n<title>Just a moment...</title>\n<!-- Cloudflare Challenge -->\n<div id=\"cf-challenge-running\">\n  Checking if the site connection is secure...\n</div>",
          log: "[ERROR] 14:23:18 - theqoo: Cloudflare challenge detected\n[WARN]  CAPTCHA 우회 실패\n[ERROR] 수집 실패: Cloudflare 차단"
        },
        solution: "Playwright + stealth 플러그인으로 우회 시도\n→ 성공률 약 60~70%, 불안정\n→ Cloudflare 업데이트마다 대응 필요",
        cost: "지속적 유지보수 필요"
      },
      {
        title: "네이버 카페 로그인 벽",
        severity: "high",
        when: "카페 글 상세 접근 시",
        detail: "네이버 카페 게시글은 로그인 + 카페 가입이 필수입니다. 네이버 로그인은 2단계 인증, CAPTCHA, 기기 인증 등 강력한 봇 방지를 적용하고 있습니다.",
        simulation: {
          request: "GET https://cafe.naver.com/article/read?clubid=xxx&articleid=xxx",
          response: "HTTP 200 OK\n\n<div class=\"login-required\">\n  카페 멤버만 볼 수 있는 게시글입니다.\n  로그인 후 이용해 주세요.\n</div>",
          log: "[ERROR] 14:23:20 - naver_cafe: Login required\n[WARN]  자동 로그인 시도 → CAPTCHA 발생\n[ERROR] 네이버 계정 보안 경고 발생!"
        },
        solution: "네이버 검색 API로 간접 수집 (제목+요약만)\n→ 본문 전체는 수집 불가\n→ 또는 수동으로 로그인 세션 유지 (반자동)",
        cost: "기능 제한 감수"
      },
      {
        title: "X(트위터) API 비용 문제",
        severity: "medium",
        when: "API 연동 시",
        detail: "X API의 무료 티어(Free)는 월 1,500건 읽기만 가능합니다. 연예인 키워드 모니터링에는 턱없이 부족하며, Basic 플랜($100/월)도 월 10,000건으로 제한됩니다.",
        simulation: {
          request: "GET https://api.twitter.com/2/tweets/search/recent?query=아이유",
          response: "HTTP 429 Too Many Requests\n\n{\n  \"title\": \"Too Many Requests\",\n  \"detail\": \"Rate limit exceeded\",\n  \"type\": \"about:blank\"\n}",
          log: "[ERROR] 14:23:22 - twitter: Rate limit exceeded\n[WARN]  일일 할당량 1,500건 소진\n[INFO]  다음 갱신: 24시간 후"
        },
        solution: "무료 티어로는 실시간 모니터링 불가\nBasic($100/월) 또는 Pro($5,000/월) 필요\n→ 또는 X 스크래핑 시도 (차단 위험 매우 높음)",
        cost: "월 $100~$5,000"
      },
      {
        title: "인스타그램 완전 차단",
        severity: "high",
        when: "즉시",
        detail: "Meta는 2024년부터 스크래핑을 매우 공격적으로 차단합니다. 공식 API도 비즈니스 계정 연동만 가능하며, 해시태그 검색 API는 아예 없습니다.",
        simulation: {
          request: "GET https://www.instagram.com/explore/tags/아이유/",
          response: "HTTP 302 Redirect → Login Page\n\n로그인하지 않은 상태에서는\n인스타그램 콘텐츠를 볼 수 없습니다.",
          log: "[ERROR] 14:23:25 - instagram: Access completely blocked\n[WARN]  로그인 시도 → 계정 정지 위험\n[FATAL] 인스타그램 수집기 비활성화 권장"
        },
        solution: "인스타그램은 수집 대상에서 제외 권장\n→ 대안: CrowdTangle(Meta 공식 도구, 미디어용)\n→ 또는 인스타 내용을 올리는 커뮤니티에서 간접 수집",
        cost: "기능 포기 또는 별도 도구 비용"
      },
    ]
  },
  {
    id: "html",
    icon: "🔧",
    name: "HTML 구조 변경 문제",
    color: "orange",
    severity: "높음",
    probability: 80,
    description: "스크래핑 대상 사이트가 HTML을 변경하면 수집기가 즉시 고장남.",
    problems: [
      {
        title: "사이트 리뉴얼/구조 변경",
        severity: "high",
        when: "예고 없이 수시로",
        detail: "커뮤니티 사이트들은 수시로 UI를 변경합니다. CSS 클래스명, HTML 구조가 바뀌면 BeautifulSoup/Playwright 셀렉터가 전부 무효화됩니다.",
        simulation: {
          request: "기존 코드: soup.select('.gall_list .ub-content .gall_tit a')",
          response: "결과: []\n\n사이트가 업데이트되어\n.gall_list → .board-list\n.gall_tit → .article-title\n으로 변경됨",
          log: "[ERROR] 수집 결과: 0건 (예상: ~50건)\n[WARN]  HTML 셀렉터 매칭 실패\n[INFO]  디시인사이드 UI 업데이트 감지\n[ACTION] 셀렉터 수동 업데이트 필요!"
        },
        solution: "1. 셀렉터를 config 파일로 분리하여 수정 용이하게\n2. 수집 결과가 0건이면 자동 알림\n3. AI 기반 셀렉터 자동 감지 (고급)",
        cost: "지속적 유지보수 인력/시간"
      },
    ]
  },
  {
    id: "legal",
    icon: "⚖️",
    name: "법적 리스크",
    color: "red",
    severity: "치명적",
    probability: 40,
    description: "크롤링 자체는 불법이 아니지만, 방법과 용도에 따라 법적 문제가 될 수 있음.",
    problems: [
      {
        title: "이용약관 위반",
        severity: "high",
        when: "크롤링 시작 시점부터",
        detail: "대부분의 플랫폼 이용약관은 자동화된 수집을 금지합니다. 약관 위반으로 계정 정지는 물론, 민사 소송 대상이 될 수 있습니다.",
        simulation: {
          request: "디시인사이드 이용약관 제15조",
          response: "\"자동화된 수단(봇, 크롤러, 스크래퍼 등)을\n이용하여 서비스의 콘텐츠를 수집하는 행위를\n금지합니다. 위반 시 법적 조치를 취할 수 있습니다.\"",
          log: "[LEGAL] 디시인사이드: 자동 수집 금지 조항 있음\n[LEGAL] 더쿠: 무단 크롤링 금지 조항 있음\n[LEGAL] 네이버: robots.txt에서 카페 크롤링 차단\n[LEGAL] X: API 외 접근 약관 위반"
        },
        solution: "1. robots.txt 반드시 준수\n2. API가 있는 플랫폼은 API만 사용\n3. 수집 빈도를 사람이 읽는 수준으로 제한\n4. 저작물 전문 복제 금지, 요약/분석만 활용",
        cost: "법률 자문 비용 (선택)"
      },
      {
        title: "개인정보보호법 위반 가능성",
        severity: "medium",
        when: "개인 식별 정보 수집 시",
        detail: "게시글 작성자의 닉네임, 프로필 사진 등을 대량으로 수집/저장하면 개인정보보호법에 저촉될 수 있습니다. 특히 특정인을 추적하는 형태가 되면 위험합니다.",
        simulation: {
          request: "수집 데이터 내 개인정보 스캔",
          response: "경고: 다음 항목에서 개인정보 감지\n- 작성자 닉네임 1,247건 저장됨\n- IP 주소 추정 패턴 3건\n- 프로필 이미지 URL 89건",
          log: "[WARN]  개인정보보호법 제15조 위반 가능성\n[WARN]  정보통신망법 제49조 위반 가능성\n[RECOMMEND] 작성자 정보 익명화 처리 필요"
        },
        solution: "1. 작성자 정보는 수집하지 않거나 즉시 해싱\n2. 개인 식별 가능 정보 자동 필터링\n3. 수집 데이터 보관 기한 설정 (예: 30일)",
        cost: "구현 복잡도 증가"
      },
    ]
  },
  {
    id: "quality",
    icon: "📉",
    name: "데이터 품질 문제",
    color: "amber",
    severity: "중간",
    probability: 70,
    description: "수집은 성공해도 데이터 품질이 기사 작성에 부적합할 수 있음.",
    problems: [
      {
        title: "노이즈 데이터 과다",
        severity: "medium",
        when: "수집 즉시",
        detail: "커뮤니티에는 광고, 어그로, 무의미한 글이 매우 많습니다. '아이유' 검색 시 실제 유의미한 글은 전체의 30~40% 정도입니다.",
        simulation: {
          request: "키워드 '아이유' 수집 결과 100건 분석",
          response: "유의미한 글: 35건 (35%)\n광고/홍보: 22건 (22%)\n어그로/낚시: 18건 (18%)\n무관한 글: 15건 (15%)\n중복 글: 10건 (10%)",
          log: "[WARN]  노이즈 비율 65% - 임계값(50%) 초과\n[INFO]  필터링 후 유효 데이터: 35/100건\n[WARN]  기사 초안 품질에 영향 가능"
        },
        solution: "1. AI 기반 관련성 점수 매기기 (Claude API)\n2. 조회수/댓글수 기준 필터링\n3. 광고 패턴 블랙리스트\n→ Claude API 호출 증가로 비용 상승",
        cost: "Claude API 비용 증가"
      },
      {
        title: "감성 분석 오류",
        severity: "medium",
        when: "분석 단계",
        detail: "한국어 커뮤니티 특유의 반어법, 비꼼, 은어, 초성체를 AI가 정확히 판단하기 어렵습니다. 'ㅋㅋㅋ'가 칭찬인지 비웃음인지 맥락에 따라 다릅니다.",
        simulation: {
          request: "감성 분석: \"아이유 진짜 대단하다 ㅋㅋㅋㅋㅋㅋ\"",
          response: "AI 판단: 긍정 (0.82)\n실제 의도: 맥락에 따라 다름\n\n\"아이유 역시 연기력 ㅋㅋ\" → 비꼼 (부정)\n\"아이유 노래 미쳤다 ㅋㅋ\" → 감탄 (긍정)\n\"ㄹㅇ 아이유 인정\" → 긍정\n\"아이유 또? ㅋ\" → 부정/피로감",
          log: "[WARN]  감성 분석 정확도 추정: 72~78%\n[WARN]  반어법/비꼼 감지 실패율: ~25%\n[INFO]  초성체 해석 실패: 12건"
        },
        solution: "1. 커뮤니티별 특성 반영한 프롬프트 튜닝\n2. 맥락 윈도우 확대 (앞뒤 댓글 포함 분석)\n3. 정확도 한계를 기사에 명시\n→ 완벽한 해결은 현재 기술로 어려움",
        cost: "프롬프트 최적화 시간"
      },
    ]
  },
  {
    id: "cost",
    icon: "💰",
    name: "비용 문제",
    color: "purple",
    severity: "높음",
    probability: 100,
    description: "예상보다 운영 비용이 클 수 있음.",
    problems: [
      {
        title: "API 비용 누적",
        severity: "high",
        when: "운영 시작 1개월 후",
        detail: "키워드 3개를 10분 간격으로 모니터링하면, 감성 분석 + 기사 생성에 Claude API 호출이 하루 수백 건 발생합니다.",
        simulation: {
          request: "월간 예상 비용 시뮬레이션\n키워드: 3개 | 수집 간격: 10분 | 플랫폼: 5개",
          response: "=== 월간 예상 비용 ===\n\nClaude API (감성분석)\n  - 일 ~300건 분석 × 30일\n  - 월 ~$45~90\n\nClaude API (기사 생성)\n  - 일 ~5건 생성 × 30일  \n  - 월 ~$15~30\n\nX API (Basic)\n  - 월 $100 고정\n\n프록시 서비스\n  - 월 $30~100\n\n서버 (VPS)\n  - 월 $10~30\n\n========================\n총 예상: 월 $200~350\n       (약 27~47만원)",
          log: "[COST]  월 예상 비용: 27~47만원\n[COST]  키워드 10개로 확장 시: 60~100만원\n[WARN]  트래픽 급증 시 비용 급등 가능"
        },
        solution: "1. 수집 간격을 30분~1시간으로 조절\n2. 감성 분석은 핫 게시글만 선별 적용\n3. X API는 무료 티어로 시작하고 필요 시 업그레이드\n4. 로컬 감성 분석 모델(KoBERT) 병행으로 API 절약",
        cost: "최적화 후 월 15~25만원"
      },
    ]
  },
  {
    id: "reliability",
    icon: "⚡",
    name: "안정성/운영 문제",
    color: "blue",
    severity: "중간",
    probability: 60,
    description: "장기 운영 시 안정성 문제가 발생할 수 있음.",
    problems: [
      {
        title: "수집기 다운 시 모니터링 공백",
        severity: "medium",
        when: "서버 장애, 네트워크 문제 시",
        detail: "프로그램이 다운되면 그 시간 동안 핫이슈를 놓칠 수 있습니다. 연예 뉴스는 타이밍이 생명인데, 2~3시간 공백이면 속보 기회를 잃습니다.",
        simulation: {
          request: "시스템 상태 확인",
          response: "=== 장애 시나리오 ===\n\n03:00 서버 메모리 부족으로 크래시\n03:00~06:30 수집 중단 (3.5시간)\n04:22 [이슈 발생] 아이돌 열애설 폭로\n04:30 더쿠/트위터 실시간 폭주\n06:30 시스템 자동 재시작\n06:31 이슈 감지 → 이미 타 매체 기사 다수\n\n→ 속보 기회 놓침!",
          log: "[FATAL] 03:00 - Out of Memory Error\n[DOWN]  수집기 전체 중단\n[MISS]  04:22 핫이슈 미감지\n[RESTART] 06:30 자동 재시작\n[LATE]  2시간 25분 늦은 감지"
        },
        solution: "1. 프로세스 모니터링 (PM2, systemd)\n2. 자동 재시작 설정\n3. 헬스체크 + 다운 시 텔레그램 알림\n4. 메모리 사용량 최적화",
        cost: "초기 설정 시간"
      },
    ]
  },
];

// ===== OVERALL RISK MATRIX =====
const RISK_MATRIX = [
  { name: "IP 차단", probability: 95, impact: 90, category: "크롤링" },
  { name: "Cloudflare", probability: 90, impact: 85, category: "크롤링" },
  { name: "로그인 벽", probability: 85, impact: 75, category: "크롤링" },
  { name: "HTML 변경", probability: 80, impact: 70, category: "유지보수" },
  { name: "노이즈 데이터", probability: 70, impact: 50, category: "품질" },
  { name: "감성분석 오류", probability: 75, impact: 45, category: "품질" },
  { name: "비용 초과", probability: 60, impact: 60, category: "비용" },
  { name: "약관 위반", probability: 40, impact: 95, category: "법적" },
  { name: "인스타 차단", probability: 98, impact: 40, category: "크롤링" },
  { name: "X API 비용", probability: 70, impact: 55, category: "비용" },
  { name: "시스템 다운", probability: 30, impact: 80, category: "운영" },
  { name: "개인정보 이슈", probability: 35, impact: 90, category: "법적" },
];

// ===== FEASIBILITY SCORE =====
const PLATFORM_FEASIBILITY = [
  { name: "네이버 블로그", score: 85, api: true, difficulty: "쉬움", status: "추천", color: "#10b981" },
  { name: "에펨코리아", score: 60, api: false, difficulty: "보통", status: "가능", color: "#f59e0b" },
  { name: "더쿠", score: 45, api: false, difficulty: "어려움", status: "도전적", color: "#f97316" },
  { name: "디시인사이드", score: 35, api: false, difficulty: "어려움", status: "도전적", color: "#f97316" },
  { name: "X (트위터)", score: 70, api: true, difficulty: "보통", status: "가능 (유료)", color: "#f59e0b" },
  { name: "네이버 카페", score: 40, api: "부분", difficulty: "어려움", status: "제한적", color: "#f97316" },
  { name: "다음 카페", score: 25, api: false, difficulty: "매우 어려움", status: "비권장", color: "#ef4444" },
  { name: "인스타그램", score: 10, api: false, difficulty: "거의 불가", status: "포기 권장", color: "#ef4444" },
];

// ===== COMPONENTS =====

const SeverityBadge = ({ level }) => {
  const styles = {
    high: "bg-red-100 text-red-700 border-red-200",
    medium: "bg-amber-100 text-amber-700 border-amber-200",
    low: "bg-green-100 text-green-700 border-green-200",
  };
  const labels = { high: "심각", medium: "보통", low: "낮음" };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${styles[level]}`}>
      {labels[level]}
    </span>
  );
};

const TerminalBlock = ({ request, response, log }) => (
  <div className="bg-gray-900 rounded-lg overflow-hidden text-xs font-mono mt-3">
    <div className="bg-gray-800 px-3 py-1.5 flex items-center gap-2">
      <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
      <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
      <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
      <span className="text-gray-400 ml-2">simulation</span>
    </div>
    <div className="p-3 space-y-2">
      <div>
        <span className="text-green-400">$ </span>
        <span className="text-white">{request}</span>
      </div>
      <div className="text-gray-300 whitespace-pre-line border-l-2 border-gray-700 pl-2">{response}</div>
      <div className="border-t border-gray-700 pt-2 text-gray-500 whitespace-pre-line">{log}</div>
    </div>
  </div>
);

const RiskMatrixChart = () => {
  const cellSize = 40;
  const margin = { left: 60, bottom: 40, top: 10, right: 10 };
  const width = 300;
  const height = 300;

  const catColors = {
    "크롤링": "#ef4444",
    "유지보수": "#f97316",
    "품질": "#f59e0b",
    "비용": "#8b5cf6",
    "법적": "#dc2626",
    "운영": "#3b82f6",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="font-bold text-gray-800 mb-1">리스크 매트릭스</h3>
      <p className="text-xs text-gray-400 mb-3">우측 상단일수록 위험도 높음</p>
      <svg width={width + margin.left + margin.right} height={height + margin.top + margin.bottom} className="mx-auto block">
        {/* Background zones */}
        <defs>
          <linearGradient id="dangerGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="50%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#fecaca" />
          </linearGradient>
        </defs>
        <rect x={margin.left} y={margin.top} width={width} height={height} fill="url(#dangerGrad)" rx="4" />

        {/* Grid */}
        {[0, 25, 50, 75, 100].map(v => (
          <g key={v}>
            <line
              x1={margin.left} y1={margin.top + height - (v / 100) * height}
              x2={margin.left + width} y2={margin.top + height - (v / 100) * height}
              stroke="#e5e7eb" strokeDasharray="3,3"
            />
            <text x={margin.left - 5} y={margin.top + height - (v / 100) * height + 4} textAnchor="end" className="text-xs fill-gray-400">{v}</text>
            <line
              x1={margin.left + (v / 100) * width} y1={margin.top}
              x2={margin.left + (v / 100) * width} y2={margin.top + height}
              stroke="#e5e7eb" strokeDasharray="3,3"
            />
            <text x={margin.left + (v / 100) * width} y={margin.top + height + 15} textAnchor="middle" className="text-xs fill-gray-400">{v}</text>
          </g>
        ))}

        {/* Axis labels */}
        <text x={margin.left + width / 2} y={margin.top + height + 35} textAnchor="middle" className="text-xs fill-gray-500 font-medium">발생 확률 (%)</text>
        <text x={15} y={margin.top + height / 2} textAnchor="middle" className="text-xs fill-gray-500 font-medium" transform={`rotate(-90, 15, ${margin.top + height / 2})`}>영향도 (%)</text>

        {/* Data points */}
        {RISK_MATRIX.map((r, i) => {
          const cx = margin.left + (r.probability / 100) * width;
          const cy = margin.top + height - (r.impact / 100) * height;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r={6} fill={catColors[r.category]} opacity={0.8} stroke="white" strokeWidth={1.5} />
              <text x={cx} y={cy - 10} textAnchor="middle" className="text-xs fill-gray-600 font-medium" style={{ fontSize: "9px" }}>{r.name}</text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-2 justify-center mt-2">
        {Object.entries(catColors).map(([cat, col]) => (
          <div key={cat} className="flex items-center gap-1 text-xs text-gray-500">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col }} />{cat}
          </div>
        ))}
      </div>
    </div>
  );
};

const FeasibilityChart = () => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <h3 className="font-bold text-gray-800 mb-1">플랫폼별 수집 실현 가능성</h3>
    <p className="text-xs text-gray-400 mb-3">100점 만점 기준 (API 유무, 차단 수준, 난이도 종합)</p>
    <div className="space-y-2.5">
      {PLATFORM_FEASIBILITY.map(p => (
        <div key={p.name} className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700 w-24 flex-shrink-0">{p.name}</span>
          <div className="flex-1 h-7 bg-gray-100 rounded-full overflow-hidden relative">
            <div
              className="h-full rounded-full transition-all duration-700 flex items-center justify-end pr-2"
              style={{ width: `${p.score}%`, backgroundColor: p.color }}
            >
              {p.score > 30 && <span className="text-xs font-bold text-white">{p.score}점</span>}
            </div>
            {p.score <= 30 && <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">{p.score}점</span>}
          </div>
          <span className={`text-xs font-medium w-16 text-right ${
            p.score >= 70 ? "text-green-600" : p.score >= 40 ? "text-amber-600" : "text-red-600"
          }`}>{p.status}</span>
        </div>
      ))}
    </div>
  </div>
);

const RecommendedPlan = () => (
  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-5">
    <h3 className="font-bold text-gray-800 mb-1 flex items-center gap-2">
      <span className="text-xl">💡</span> 현실적 권장 플랜
    </h3>
    <p className="text-sm text-gray-500 mb-4">리스크를 최소화하면서 실용적으로 시작하는 방법</p>

    <div className="space-y-3">
      {[
        {
          phase: "Phase 1",
          title: "안전한 API 기반 수집",
          items: ["네이버 블로그 (검색 API - 무료, 안정)", "X 트위터 (무료 티어로 시작)"],
          risk: "낮음",
          cost: "무료",
        },
        {
          phase: "Phase 2",
          title: "비교적 안전한 스크래핑 추가",
          items: ["에펨코리아 (정적 크롤링, 상대적으로 관대)", "네이버 카페 (검색 API 간접 수집)"],
          risk: "중간",
          cost: "프록시 월 3만원",
        },
        {
          phase: "Phase 3",
          title: "고위험 플랫폼 도전",
          items: ["더쿠 (Cloudflare 우회 필요)", "디시인사이드 (IP 차단 대응 필요)"],
          risk: "높음",
          cost: "프록시 확대 월 5~10만원",
        },
        {
          phase: "제외",
          title: "수집 포기 권장",
          items: ["인스타그램 (사실상 불가)", "다음 카페 (API 없음 + 로그인 필수)"],
          risk: "-",
          cost: "간접 수집으로 대체",
        },
      ].map(p => (
        <div key={p.phase} className={`bg-white rounded-lg p-3 border ${p.phase === "제외" ? "border-red-200" : "border-gray-200"}`}>
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${
              p.phase === "Phase 1" ? "bg-green-100 text-green-700" :
              p.phase === "Phase 2" ? "bg-amber-100 text-amber-700" :
              p.phase === "Phase 3" ? "bg-orange-100 text-orange-700" :
              "bg-red-100 text-red-700"
            }`}>{p.phase}</span>
            <span className="text-xs text-gray-400">{p.cost}</span>
          </div>
          <p className="text-sm font-medium text-gray-800">{p.title}</p>
          <div className="mt-1">
            {p.items.map((item, i) => (
              <p key={i} className="text-xs text-gray-500">• {item}</p>
            ))}
          </div>
        </div>
      ))}
    </div>

    <div className="mt-4 bg-white rounded-lg p-3 border border-blue-200">
      <p className="text-sm font-medium text-blue-800 mb-1">예상 월간 운영 비용 (현실적)</p>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex justify-between"><span className="text-gray-600">Claude API</span><span className="font-medium">~$50 (7만원)</span></div>
        <div className="flex justify-between"><span className="text-gray-600">프록시</span><span className="font-medium">~$30 (4만원)</span></div>
        <div className="flex justify-between"><span className="text-gray-600">서버 (VPS)</span><span className="font-medium">~$15 (2만원)</span></div>
        <div className="flex justify-between"><span className="text-gray-600">X API (선택)</span><span className="font-medium">$0~100</span></div>
      </div>
      <div className="border-t border-gray-200 mt-2 pt-2 flex justify-between text-sm font-bold text-blue-800">
        <span>합계</span>
        <span>월 13~27만원</span>
      </div>
    </div>
  </div>
);


// ===== MAIN APP =====
export default function RiskSimulation() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [expandedProblem, setExpandedProblem] = useState(null);
  const [tab, setTab] = useState("problems"); // problems, matrix, plan

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center text-white text-sm">⚠️</div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">CelebPulse 리스크 시뮬레이션</h1>
              <p className="text-xs text-gray-400">실제 구현 시 예상되는 문제점과 대응 방안</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto flex gap-1 px-4">
          {[
            { id: "problems", label: "문제점 시뮬레이션", icon: "🔴" },
            { id: "matrix", label: "리스크 매트릭스", icon: "📊" },
            { id: "plan", label: "현실적 권장 플랜", icon: "💡" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                tab === t.id ? "border-red-500 text-red-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* TAB: Problems */}
        {tab === "problems" && (
          <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-red-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">치명적 문제</p>
                <p className="text-2xl font-bold text-red-600">5건</p>
                <p className="text-xs text-red-400">즉시 대응 필요</p>
              </div>
              <div className="bg-amber-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">주의 필요</p>
                <p className="text-2xl font-bold text-amber-600">4건</p>
                <p className="text-xs text-amber-400">우회 방안 있음</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">예상 추가 비용</p>
                <p className="text-2xl font-bold text-blue-600">월 13~27만</p>
                <p className="text-xs text-blue-400">최적화 후 기준</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">수집 가능 플랫폼</p>
                <p className="text-2xl font-bold text-purple-600">4~5개</p>
                <p className="text-xs text-purple-400">8개 중 현실적</p>
              </div>
            </div>

            {/* Category List */}
            <div className="space-y-3">
              {RISK_CATEGORIES.map(cat => (
                <div key={cat.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                    className="w-full text-left p-4 flex items-center justify-between hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{cat.icon}</span>
                      <div>
                        <h3 className="font-bold text-gray-800">{cat.name}</h3>
                        <p className="text-xs text-gray-500">{cat.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="text-right">
                        <div className="text-xs text-gray-400">발생 확률</div>
                        <div className={`text-sm font-bold ${cat.probability > 70 ? "text-red-600" : cat.probability > 40 ? "text-amber-600" : "text-green-600"}`}>
                          {cat.probability}%
                        </div>
                      </div>
                      <span className={`text-gray-400 transition transform ${selectedCategory === cat.id ? "rotate-180" : ""}`}>▼</span>
                    </div>
                  </button>

                  {selectedCategory === cat.id && (
                    <div className="border-t border-gray-100 p-4 space-y-3">
                      {cat.problems.map((prob, pi) => (
                        <div key={pi} className="border border-gray-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => setExpandedProblem(expandedProblem === `${cat.id}-${pi}` ? null : `${cat.id}-${pi}`)}
                            className="w-full text-left p-3 flex items-center justify-between hover:bg-gray-50 transition"
                          >
                            <div className="flex items-center gap-2">
                              <SeverityBadge level={prob.severity} />
                              <span className="font-medium text-sm text-gray-800">{prob.title}</span>
                            </div>
                            <span className="text-xs text-gray-400">{prob.when}</span>
                          </button>

                          {expandedProblem === `${cat.id}-${pi}` && (
                            <div className="border-t border-gray-100 p-3 space-y-3 bg-gray-50">
                              <p className="text-sm text-gray-600">{prob.detail}</p>

                              <TerminalBlock
                                request={prob.simulation.request}
                                response={prob.simulation.response}
                                log={prob.simulation.log}
                              />

                              <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                                <p className="text-xs font-bold text-blue-700 mb-1">대응 방안</p>
                                <p className="text-sm text-blue-800 whitespace-pre-line">{prob.solution}</p>
                                {prob.cost && (
                                  <p className="text-xs text-blue-500 mt-1">예상 비용: {prob.cost}</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Matrix */}
        {tab === "matrix" && (
          <div className="space-y-4">
            <RiskMatrixChart />
            <FeasibilityChart />
          </div>
        )}

        {/* TAB: Plan */}
        {tab === "plan" && (
          <div className="space-y-4">
            <RecommendedPlan />

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <span>📋</span> 설계서 수정 권장사항
              </h3>
              <div className="space-y-2">
                {[
                  { status: "remove", text: "인스타그램 수집기 제거 → 사실상 구현 불가" },
                  { status: "remove", text: "다음 카페 수집기 제거 → API 없음, 로그인 필수" },
                  { status: "change", text: "네이버 카페 → 검색 API 간접 수집으로 변경 (제목+요약만)" },
                  { status: "add", text: "프록시 로테이션 모듈 추가 (utils/proxy.py 강화)" },
                  { status: "add", text: "수집기 헬스체크 + 자동 복구 모듈 추가" },
                  { status: "add", text: "노이즈 필터링 모듈 추가 (AI 기반 관련성 점수)" },
                  { status: "change", text: "감성 분석 → 커뮤니티 특화 프롬프트로 정확도 개선" },
                  { status: "add", text: "월간 비용 대시보드 추가 (API 사용량 추적)" },
                ].map((item, i) => (
                  <div key={i} className={`flex items-start gap-2 p-2 rounded-lg text-sm ${
                    item.status === "remove" ? "bg-red-50" : item.status === "add" ? "bg-green-50" : "bg-amber-50"
                  }`}>
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${
                      item.status === "remove" ? "bg-red-200 text-red-700" :
                      item.status === "add" ? "bg-green-200 text-green-700" :
                      "bg-amber-200 text-amber-700"
                    }`}>
                      {item.status === "remove" ? "삭제" : item.status === "add" ? "추가" : "변경"}
                    </span>
                    <span className="text-gray-700">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
