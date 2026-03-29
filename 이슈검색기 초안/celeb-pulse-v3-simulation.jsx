import { useState, useEffect, useRef } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

// ===== PC CHECK =====
const PC_CHECK_STEPS = [
  { label: "Windows 버전 확인", cmd: "winver", status: "pass", result: "Windows 10/11 → ✅ 호환" },
  { label: "CPU 확인", cmd: "wmic cpu get name", status: "pass", result: "i5 이상이면 충분 → ✅" },
  { label: "RAM 확인", cmd: "시작 → 시스템 정보", status: "check", result: "8GB: 기본 가능 | 16GB: 권장 | 32GB: 최적" },
  { label: "디스크 여유공간", cmd: "dir C:\\", status: "pass", result: "10GB 이상 여유 필요 → 확인 필요" },
  { label: "Python 설치", cmd: "python --version", status: "need", result: "미설치 시 python.org에서 3.11+ 설치" },
  { label: "Ollama 설치", cmd: "ollama --version", status: "need", result: "ollama.ai에서 설치 (기사 생성용)" },
];

// ===== THEQOO DATA =====
const THEQOO_ANALYSIS = {
  url: "https://theqoo.net/square",
  accessible: true,
  cloudflare: true,
  structure: "XpressEngine(XE) 기반",
  selectors: {
    title: ".title a",
    author: ".author",
    views: ".count",
    date: ".time",
    content: ".document_content"
  },
  categories: ["전체", "연예", "일상", "정치", "유머"],
  difficulty: "중~상 (Cloudflare 우회 필요)",
};

// ===== MOCK: 실시간 새글 =====
const REALTIME_NEW_POSTS = [
  { id: 1, time: "14:32:15", platform: "네이트", title: "[단독] 아이유, 4월 컴백 확정...타이틀곡 'Shopper' 공개", keyword: "아이유", views: 0, comments: 0, mentions: 3, isNew: true },
  { id: 2, time: "14:31:42", platform: "더쿠", title: "아이유 새 앨범 트랙리스트 나왔는데 미쳤다", keyword: "아이유", views: 1250, comments: 89, mentions: 12, isNew: true },
  { id: 3, time: "14:30:58", platform: "네이트", title: "뉴진스 vs 하이브, 계약 분쟁 2차 심리 결과는?", keyword: "뉴진스", views: 0, comments: 0, mentions: 7, isNew: true },
  { id: 4, time: "14:29:33", platform: "에펨코리아", title: "아이유 이번 앨범 프로듀서 라인업 ㄷㄷ", keyword: "아이유", views: 820, comments: 34, mentions: 5, isNew: false },
  { id: 5, time: "14:28:10", platform: "더쿠", title: "송강 새 드라마 촬영 현장 사진 유출", keyword: "송강", views: 3400, comments: 156, mentions: 2, isNew: false },
  { id: 6, time: "14:27:45", platform: "네이버블로그", title: "아이유 콘서트 후기 - 잠실 주경기장 추가 공연 떡밥", keyword: "아이유", views: 2100, comments: 12, mentions: 4, isNew: false },
  { id: 7, time: "14:26:22", platform: "네이트", title: "에스파 카리나, 화보 촬영 현장 비하인드 공개", keyword: "에스파", views: 0, comments: 0, mentions: 1, isNew: true },
  { id: 8, time: "14:25:01", platform: "디시", title: "아이유 신곡 선공개 떡밥 총정리.jpg", keyword: "아이유", views: 5600, comments: 210, mentions: 8, isNew: false },
];

// ===== MOCK: 실시간 조회 상위 =====
const REALTIME_TOP_POSTS = [
  { rank: 1, platform: "네이트", title: "[단독] 아이유, 4월 컴백 확정...'Shopper' 첫 공개", views: 89420, comments: 2341, sentiment: 0.85, keyword: "아이유", trend: "up" },
  { rank: 2, platform: "더쿠", title: "아이유 새 앨범 티저 나왔는데 진짜 미쳤다", views: 52300, comments: 1523, sentiment: 0.92, keyword: "아이유", trend: "up" },
  { rank: 3, platform: "네이트", title: "뉴진스 하이브 계약 분쟁, 2차 심리 쟁점 정리", views: 45100, comments: 3210, sentiment: -0.15, keyword: "뉴진스", trend: "same" },
  { rank: 4, platform: "네이트", title: "송강♥김유정 열애설? 소속사 '확인 중'", views: 38900, comments: 1890, sentiment: 0.45, keyword: "송강", trend: "up" },
  { rank: 5, platform: "에펨코리아", title: "아이유 이번 컴백 프로듀서 제휘+박원 조합", views: 28700, comments: 890, sentiment: 0.78, keyword: "아이유", trend: "down" },
  { rank: 6, platform: "더쿠", title: "에스파 신곡 티저 반응 정리", views: 21500, comments: 567, sentiment: 0.62, keyword: "에스파", trend: "same" },
];

// ===== MOCK: 키워드 언급률 =====
const KEYWORD_MENTION_DATA = [
  {
    keyword: "아이유",
    totalMentions: 847,
    mentionRate: 34.2,
    platforms: { 네이트: 245, 더쿠: 210, 네이버: 188, 에펨: 112, 디시: 92 },
    hourlyData: [
      { hour: "08시", count: 12, rate: 8 },
      { hour: "09시", count: 25, rate: 15 },
      { hour: "10시", count: 48, rate: 22 },
      { hour: "11시", count: 85, rate: 31 },
      { hour: "12시", count: 120, rate: 38 },
      { hour: "13시", count: 155, rate: 42 },
      { hour: "14시", count: 189, rate: 45 },
    ],
    sentiment: 0.78,
    relatedKeywords: [
      { word: "컴백", count: 312, rate: 36.8 },
      { word: "신곡", count: 245, rate: 28.9 },
      { word: "Shopper", count: 198, rate: 23.4 },
      { word: "앨범", count: 156, rate: 18.4 },
      { word: "콘서트", count: 134, rate: 15.8 },
      { word: "음원차트", count: 98, rate: 11.6 },
    ],
    confirmRate: 72,
    sources: [
      { type: "공식 발표", count: 3, confirmed: true },
      { type: "언론 보도", count: 12, confirmed: true },
      { type: "커뮤니티 추측", count: 45, confirmed: false },
      { type: "SNS 루머", count: 8, confirmed: false },
    ]
  },
  {
    keyword: "뉴진스",
    totalMentions: 523,
    mentionRate: 21.1,
    platforms: { 네이트: 189, 더쿠: 145, 네이버: 98, 에펨: 56, 디시: 35 },
    hourlyData: [
      { hour: "08시", count: 15, rate: 12 },
      { hour: "09시", count: 32, rate: 18 },
      { hour: "10시", count: 55, rate: 22 },
      { hour: "11시", count: 78, rate: 25 },
      { hour: "12시", count: 95, rate: 24 },
      { hour: "13시", count: 110, rate: 22 },
      { hour: "14시", count: 118, rate: 20 },
    ],
    sentiment: -0.12,
    relatedKeywords: [
      { word: "하이브", count: 234, rate: 44.7 },
      { word: "계약", count: 198, rate: 37.9 },
      { word: "분쟁", count: 167, rate: 31.9 },
      { word: "민희진", count: 123, rate: 23.5 },
    ],
    confirmRate: 85,
    sources: [
      { type: "법원 공개", count: 2, confirmed: true },
      { type: "언론 보도", count: 18, confirmed: true },
      { type: "커뮤니티 추측", count: 32, confirmed: false },
    ]
  },
  {
    keyword: "송강",
    totalMentions: 312,
    mentionRate: 12.6,
    platforms: { 네이트: 134, 더쿠: 89, 네이버: 45, 에펨: 28, 디시: 16 },
    hourlyData: [
      { hour: "08시", count: 5, rate: 4 },
      { hour: "09시", count: 8, rate: 5 },
      { hour: "10시", count: 12, rate: 6 },
      { hour: "11시", count: 45, rate: 15 },
      { hour: "12시", count: 89, rate: 28 },
      { hour: "13시", count: 95, rate: 22 },
      { hour: "14시", count: 58, rate: 14 },
    ],
    sentiment: 0.45,
    relatedKeywords: [
      { word: "열애", count: 145, rate: 46.5 },
      { word: "김유정", count: 132, rate: 42.3 },
      { word: "소속사", count: 89, rate: 28.5 },
    ],
    confirmRate: 15,
    sources: [
      { type: "공식 발표", count: 0, confirmed: false },
      { type: "언론 보도", count: 2, confirmed: false },
      { type: "커뮤니티 추측", count: 28, confirmed: false },
      { type: "목격담", count: 5, confirmed: false },
    ]
  },
];

const MENTION_TREND_DATA = [
  { time: "08시", 아이유: 8, 뉴진스: 12, 송강: 4 },
  { time: "09시", 아이유: 15, 뉴진스: 18, 송강: 5 },
  { time: "10시", 아이유: 22, 뉴진스: 22, 송강: 6 },
  { time: "11시", 아이유: 31, 뉴진스: 25, 송강: 15 },
  { time: "12시", 아이유: 38, 뉴진스: 24, 송강: 28 },
  { time: "13시", 아이유: 42, 뉴진스: 22, 송강: 22 },
  { time: "14시", 아이유: 45, 뉴진스: 20, 송강: 14 },
];

// ===== COMPONENTS =====
const PlatformBadge = ({ platform }) => {
  const colors = {
    "네이트": "bg-red-100 text-red-700",
    "더쿠": "bg-purple-100 text-purple-700",
    "디시": "bg-blue-100 text-blue-700",
    "네이버블로그": "bg-green-100 text-green-700",
    "에펨코리아": "bg-orange-100 text-orange-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[platform] || "bg-gray-100 text-gray-700"}`}>{platform}</span>;
};

const ConfirmBadge = ({ rate }) => {
  const color = rate >= 70 ? "bg-green-100 text-green-700 border-green-300" :
                rate >= 40 ? "bg-amber-100 text-amber-700 border-amber-300" :
                "bg-red-100 text-red-700 border-red-300";
  const label = rate >= 70 ? "확인됨" : rate >= 40 ? "부분 확인" : "미확인";
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>
      {label} {rate}%
    </span>
  );
};

// ===== PC CHECK PAGE =====
const PCCheckPage = () => {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);

  const runCheck = () => {
    setRunning(true);
    setStep(0);
    let i = 0;
    const iv = setInterval(() => {
      i++;
      if (i >= PC_CHECK_STEPS.length) { clearInterval(iv); setRunning(false); }
      else setStep(i);
    }, 600);
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-4">
        <h3 className="font-bold text-gray-800 mb-2">내 PC에서 CelebPulse 실행 가능할까?</h3>
        <p className="text-sm text-gray-600 mb-3">Windows에서 아래 방법으로 RAM을 확인하세요:</p>
        <div className="bg-white rounded-lg p-3 border border-blue-100 text-sm space-y-1">
          <p className="font-medium text-blue-800">방법 1: <code className="bg-blue-50 px-1 rounded">Ctrl + Shift + Esc</code> → 작업 관리자 → 성능 탭 → 메모리</p>
          <p className="font-medium text-blue-800">방법 2: <code className="bg-blue-50 px-1 rounded">Win + I</code> → 시스템 → 정보 → 설치된 RAM</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800">호환성 점검</h3>
          <button onClick={runCheck} disabled={running} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${running ? "bg-gray-200 text-gray-400" : "bg-blue-500 text-white hover:bg-blue-600"}`}>
            {running ? "점검 중..." : "▶ 점검 시작"}
          </button>
        </div>

        <div className="space-y-2">
          {PC_CHECK_STEPS.map((s, i) => (
            <div key={i} className={`flex items-center gap-3 p-3 rounded-lg transition ${i <= step ? "bg-gray-50" : ""}`}>
              <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                {i > step ? <span className="w-4 h-4 rounded-full border-2 border-gray-300" /> :
                 i === step && running ? <span className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" /> :
                 s.status === "pass" ? <span className="text-green-500 text-sm">✅</span> :
                 s.status === "check" ? <span className="text-amber-500 text-sm">⚠️</span> :
                 <span className="text-blue-500 text-sm">📥</span>}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-gray-800">{s.label}</span>
                  <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-500">{s.cmd}</code>
                </div>
                {i <= step && <p className="text-xs text-gray-500 mt-0.5">{s.result}</p>}
              </div>
            </div>
          ))}
        </div>

        {step >= PC_CHECK_STEPS.length - 1 && !running && (
          <div className="mt-4 space-y-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm font-bold text-green-800">RAM별 실행 가이드</p>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex items-start gap-2">
                  <span className="bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded font-bold flex-shrink-0">8GB</span>
                  <span className="text-gray-600">KoBERT 감성분석 ✅ | Ollama는 phi3:mini(3.8B) 사용 | 수집 3개 플랫폼 동시 가능</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="bg-green-200 text-green-800 px-1.5 py-0.5 rounded font-bold flex-shrink-0">16GB</span>
                  <span className="text-gray-600">모든 기능 원활 ✅ | Ollama llama3.1:8B 사용 가능 | 5개 플랫폼 동시 수집</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="bg-blue-200 text-blue-800 px-1.5 py-0.5 rounded font-bold flex-shrink-0">32GB</span>
                  <span className="text-gray-600">최적 환경 ✅ | 대형 모델 + 모든 플랫폼 동시 수집 + 대시보드 동시 실행</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TheQoo Square Analysis */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <span className="text-purple-500">🟣</span> 더쿠 스퀘어 게시판 연동 분석
        </h3>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-green-50 rounded-lg p-3 border border-green-200">
            <p className="text-xs text-gray-500">접근 가능성</p>
            <p className="text-lg font-bold text-green-700">✅ 가능</p>
            <p className="text-xs text-gray-500 mt-1">로그인 없이 게시글 목록 접근 가능</p>
          </div>
          <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
            <p className="text-xs text-gray-500">Cloudflare</p>
            <p className="text-lg font-bold text-amber-700">⚠️ 있음</p>
            <p className="text-xs text-gray-500 mt-1">Playwright + stealth로 우회 가능</p>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg overflow-hidden text-xs font-mono">
          <div className="bg-gray-800 px-3 py-1.5 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span className="text-gray-400 ml-2">더쿠 스퀘어 URL 구조</span>
          </div>
          <div className="p-3 text-gray-300 space-y-1">
            <p><span className="text-green-400">스퀘어 메인:</span> theqoo.net/square</p>
            <p><span className="text-green-400">연예 카테고리:</span> theqoo.net/square?category=연예</p>
            <p><span className="text-green-400">개별 게시글:</span> theqoo.net/square/[게시글ID]</p>
            <p><span className="text-green-400">실시간 인기:</span> theqoo.net/hot</p>
            <p className="text-gray-500 mt-2"># XpressEngine(XE) 기반 → 구조 예측 가능</p>
            <p className="text-gray-500"># 게시글 목록: .title a, .count, .time</p>
            <p className="text-gray-500"># 게시글 내용: .document_content</p>
          </div>
        </div>

        <div className="mt-3 bg-purple-50 rounded-lg p-3 border border-purple-200">
          <p className="text-sm font-medium text-purple-800 mb-1">수집 가능 데이터</p>
          <div className="grid grid-cols-2 gap-1 text-xs text-purple-700">
            <span>✅ 게시글 제목/본문</span>
            <span>✅ 조회수/추천수</span>
            <span>✅ 댓글 내용</span>
            <span>✅ 작성 시간</span>
            <span>✅ 카테고리 (연예 필터)</span>
            <span>✅ 실시간 인기글</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ===== REALTIME MONITORING PAGE =====
const RealtimeMonitorPage = () => {
  const [tab, setTab] = useState("new"); // new | top
  const [filterKeyword, setFilterKeyword] = useState("전체");
  const [blinkIds, setBlinkIds] = useState([]);

  useEffect(() => {
    const iv = setInterval(() => {
      setBlinkIds([Math.floor(Math.random() * 3) + 1]);
      setTimeout(() => setBlinkIds([]), 1000);
    }, 4000);
    return () => clearInterval(iv);
  }, []);

  const keywords = ["전체", "아이유", "뉴진스", "송강", "에스파"];

  const filteredNew = filterKeyword === "전체" ? REALTIME_NEW_POSTS : REALTIME_NEW_POSTS.filter(p => p.keyword === filterKeyword);
  const filteredTop = filterKeyword === "전체" ? REALTIME_TOP_POSTS : REALTIME_TOP_POSTS.filter(p => p.keyword === filterKeyword);

  return (
    <div className="space-y-4">
      {/* Keyword Filter */}
      <div className="flex gap-2 flex-wrap">
        {keywords.map(kw => (
          <button key={kw} onClick={() => setFilterKeyword(kw)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
              filterKeyword === kw ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}>{kw}</button>
        ))}
      </div>

      {/* Tab Switch */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
        <button onClick={() => setTab("new")}
          className={`flex-1 py-2 rounded-md text-sm font-medium transition ${tab === "new" ? "bg-white shadow text-blue-600" : "text-gray-500"}`}>
          🆕 실시간 새글
        </button>
        <button onClick={() => setTab("top")}
          className={`flex-1 py-2 rounded-md text-sm font-medium transition ${tab === "top" ? "bg-white shadow text-blue-600" : "text-gray-500"}`}>
          🔥 실시간 조회 상위
        </button>
      </div>

      {/* New Posts */}
      {tab === "new" && (
        <div className="space-y-1.5">
          {filteredNew.map(post => (
            <div key={post.id}
              className={`flex items-center gap-3 p-3 rounded-lg border transition ${
                blinkIds.includes(post.id) ? "bg-blue-50 border-blue-300 scale-[1.01]" :
                post.isNew ? "bg-yellow-50 border-yellow-200" : "bg-white border-gray-100"
              }`}>
              <span className="text-xs text-gray-400 w-16 flex-shrink-0 font-mono">{post.time}</span>
              <PlatformBadge platform={post.platform} />
              {post.isNew && <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded font-bold animate-pulse">NEW</span>}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{post.title}</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-400 flex-shrink-0">
                <span>👁 {post.views.toLocaleString()}</span>
                <span>💬 {post.comments}</span>
                <span className="bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-medium">언급 {post.mentions}건</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top Posts */}
      {tab === "top" && (
        <div className="space-y-1.5">
          {filteredTop.map(post => (
            <div key={post.rank} className="flex items-center gap-3 p-3 rounded-lg bg-white border border-gray-100">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                post.rank === 1 ? "bg-yellow-100 text-yellow-700" :
                post.rank === 2 ? "bg-gray-100 text-gray-600" :
                post.rank === 3 ? "bg-amber-100 text-amber-700" :
                "bg-gray-50 text-gray-400"
              }`}>{post.rank}</div>
              <PlatformBadge platform={post.platform} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{post.title}</p>
              </div>
              <div className="flex items-center gap-3 text-xs flex-shrink-0">
                <span className="text-gray-400">👁 {post.views.toLocaleString()}</span>
                <span className="text-gray-400">💬 {post.comments.toLocaleString()}</span>
                <span className={post.trend === "up" ? "text-red-500" : post.trend === "down" ? "text-blue-500" : "text-gray-400"}>
                  {post.trend === "up" ? "📈" : post.trend === "down" ? "📉" : "➡️"}
                </span>
                <div className="w-12 h-4 rounded-full overflow-hidden bg-gray-200">
                  <div className="h-full rounded-full" style={{
                    width: `${((post.sentiment + 1) / 2) * 100}%`,
                    backgroundColor: post.sentiment > 0.3 ? "#10b981" : post.sentiment > -0.3 ? "#6b7280" : "#ef4444"
                  }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ===== KEYWORD MENTION PAGE =====
const KeywordMentionPage = () => {
  const [selectedKw, setSelectedKw] = useState(0);
  const kw = KEYWORD_MENTION_DATA[selectedKw];

  return (
    <div className="space-y-4">
      {/* Keyword Selector */}
      <div className="flex gap-2">
        {KEYWORD_MENTION_DATA.map((k, i) => (
          <button key={i} onClick={() => setSelectedKw(i)}
            className={`flex-1 p-3 rounded-xl border text-left transition ${
              selectedKw === i ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white hover:bg-gray-50"
            }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-800">{k.keyword}</span>
              <ConfirmBadge rate={k.confirmRate} />
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-gray-500">언급 {k.totalMentions}건</span>
              <span className={`text-xs font-bold ${k.mentionRate > 30 ? "text-red-600" : k.mentionRate > 15 ? "text-amber-600" : "text-gray-500"}`}>
                점유율 {k.mentionRate}%
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Mention Rate Gauge */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">"{kw.keyword}" 키워드 언급률</h3>
        <div className="flex items-center gap-6">
          {/* Circular Gauge */}
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
              <circle cx="50" cy="50" r="42" fill="none"
                stroke={kw.mentionRate > 30 ? "#ef4444" : kw.mentionRate > 15 ? "#f59e0b" : "#6b7280"}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${kw.mentionRate * 2.64} 264`} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-gray-800">{kw.mentionRate}%</span>
              <span className="text-xs text-gray-400">언급률</span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex-1 space-y-2">
            <div className="flex justify-between p-2 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-600">총 언급 수</span>
              <span className="text-sm font-bold text-gray-800">{kw.totalMentions}건</span>
            </div>
            <div className="flex justify-between p-2 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-600">감성 평균</span>
              <span className={`text-sm font-bold ${kw.sentiment > 0.3 ? "text-green-600" : kw.sentiment > -0.3 ? "text-gray-600" : "text-red-600"}`}>
                {kw.sentiment > 0 ? "+" : ""}{kw.sentiment.toFixed(2)} ({kw.sentiment > 0.3 ? "긍정" : kw.sentiment > -0.3 ? "중립" : "부정"})
              </span>
            </div>
            <div className="flex justify-between p-2 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-600">확인율</span>
              <ConfirmBadge rate={kw.confirmRate} />
            </div>
          </div>
        </div>
      </div>

      {/* Mention Trend Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">시간대별 언급률 추이 (%)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={MENTION_TREND_DATA}>
            <defs>
              <linearGradient id="colorIU" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorNJ" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorSG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit="%" />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            <Area type="monotone" dataKey="아이유" stroke="#8b5cf6" strokeWidth={2} fill="url(#colorIU)" />
            <Area type="monotone" dataKey="뉴진스" stroke="#06b6d4" strokeWidth={2} fill="url(#colorNJ)" />
            <Area type="monotone" dataKey="송강" stroke="#f59e0b" strokeWidth={2} fill="url(#colorSG)" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-1">
          {[{n:"아이유",c:"#8b5cf6"},{n:"뉴진스",c:"#06b6d4"},{n:"송강",c:"#f59e0b"}].map(l => (
            <div key={l.n} className="flex items-center gap-1 text-xs text-gray-600">
              <span className="w-3 h-1 rounded" style={{backgroundColor:l.c}} />{l.n}
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Rate Detail */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-1">"{kw.keyword}" 정보 확인율</h3>
        <p className="text-xs text-gray-400 mb-3">수집된 정보의 출처별 신뢰도 분석</p>

        <div className="relative mb-4">
          <div className="h-8 rounded-full overflow-hidden bg-gray-100 flex">
            {kw.sources.map((s, i) => {
              const total = kw.sources.reduce((a, b) => a + b.count, 0);
              const pct = (s.count / total) * 100;
              return (
                <div key={i} className="h-full flex items-center justify-center text-xs font-medium text-white"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: s.confirmed ? "#10b981" : "#f59e0b",
                    minWidth: pct > 5 ? undefined : 0,
                  }}>
                  {pct > 10 && `${Math.round(pct)}%`}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          {kw.sources.map((s, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${s.confirmed ? "bg-green-500" : "bg-amber-500"}`} />
                <span className="text-sm text-gray-700">{s.type}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-800">{s.count}건</span>
                <span className={`text-xs px-1.5 py-0.5 rounded ${s.confirmed ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                  {s.confirmed ? "✓ 확인" : "? 미확인"}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs font-bold text-blue-800 mb-1">기자용 판단 가이드</p>
          <div className="text-xs text-blue-700 space-y-0.5">
            {kw.confirmRate >= 70 ? (
              <>
                <p>✅ 확인율 {kw.confirmRate}% - <strong>기사 작성 가능</strong></p>
                <p>공식 발표 또는 다수 언론 보도가 있어 사실 확인이 충분합니다.</p>
              </>
            ) : kw.confirmRate >= 40 ? (
              <>
                <p>⚠️ 확인율 {kw.confirmRate}% - <strong>추가 확인 필요</strong></p>
                <p>일부 확인된 정보가 있으나, 팩트체크 후 기사 작성을 권장합니다.</p>
              </>
            ) : (
              <>
                <p>🔴 확인율 {kw.confirmRate}% - <strong>기사 작성 보류 권장</strong></p>
                <p>대부분 커뮤니티 추측 또는 루머입니다. 공식 확인 전까지 대기하세요.</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Platform Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">플랫폼별 언급 분포</h3>
        <div className="space-y-2">
          {Object.entries(kw.platforms).map(([platform, count]) => {
            const pct = (count / kw.totalMentions) * 100;
            return (
              <div key={platform} className="flex items-center gap-3">
                <span className="text-sm text-gray-700 w-16">{platform}</span>
                <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500 flex items-center justify-end pr-2 transition-all duration-500" style={{ width: `${pct}%` }}>
                    {pct > 15 && <span className="text-xs font-bold text-white">{count}</span>}
                  </div>
                </div>
                <span className="text-xs text-gray-400 w-10 text-right">{pct.toFixed(0)}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Related Keywords */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">연관 키워드 + 동시 언급률</h3>
        <div className="space-y-1.5">
          {kw.relatedKeywords.map((rk, i) => (
            <div key={i} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-800 w-20">#{rk.word}</span>
              <div className="flex-1 h-5 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-indigo-500 transition-all duration-500"
                  style={{ width: `${rk.rate}%` }} />
              </div>
              <span className="text-xs font-bold text-indigo-600 w-16 text-right">{rk.rate}%</span>
              <span className="text-xs text-gray-400 w-12 text-right">{rk.count}건</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">* 동시 언급률 = "{kw.keyword}"와 함께 언급된 비율</p>
      </div>
    </div>
  );
};


// ===== MAIN APP =====
export default function CelebPulseV3() {
  const [page, setPage] = useState("pc");

  const pages = [
    { id: "pc", label: "PC 점검 + 더쿠", icon: "💻" },
    { id: "realtime", label: "실시간 모니터링", icon: "📡" },
    { id: "keyword", label: "키워드 언급률", icon: "🔍" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">CP</div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">CelebPulse v3 시뮬레이션</h1>
              <p className="text-xs text-gray-400">PC 호환성 + 더쿠 연동 + 키워드 언급률/확인율</p>
            </div>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 bg-green-50 rounded-lg">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs text-green-700">LIVE 시뮬레이션</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto flex gap-1 px-4">
          {pages.map(p => (
            <button key={p.id} onClick={() => setPage(p.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                page === p.id ? "border-indigo-500 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        {page === "pc" && <PCCheckPage />}
        {page === "realtime" && <RealtimeMonitorPage />}
        {page === "keyword" && <KeywordMentionPage />}
      </div>
    </div>
  );
}
