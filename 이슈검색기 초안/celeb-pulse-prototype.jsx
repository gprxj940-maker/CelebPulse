import { useState, useEffect } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// ===== MOCK DATA =====
const MOCK_KEYWORDS = [
  { id: 1, keyword: "아이유", category: "가수", active: true },
  { id: 2, keyword: "뉴진스", category: "아이돌", active: true },
  { id: 3, keyword: "송강", category: "배우", active: true },
  { id: 4, keyword: "에스파", category: "아이돌", active: false },
];

const MOCK_TREND_DATA = [
  { time: "00시", 더쿠: 12, 디시: 8, 네이버: 15, 트위터: 22 },
  { time: "02시", 더쿠: 8, 디시: 5, 네이버: 10, 트위터: 15 },
  { time: "04시", 더쿠: 3, 디시: 2, 네이버: 5, 트위터: 8 },
  { time: "06시", 더쿠: 5, 디시: 4, 네이버: 8, 트위터: 10 },
  { time: "08시", 더쿠: 18, 디시: 12, 네이버: 22, 트위터: 30 },
  { time: "10시", 더쿠: 45, 디시: 28, 네이버: 38, 트위터: 65 },
  { time: "12시", 더쿠: 72, 디시: 45, 네이버: 55, 트위터: 95 },
  { time: "14시", 더쿠: 88, 디시: 52, 네이버: 68, 트위터: 120 },
  { time: "16시", 더쿠: 65, 디시: 40, 네이버: 50, 트위터: 85 },
  { time: "18시", 더쿠: 92, 디시: 58, 네이버: 75, 트위터: 130 },
  { time: "20시", 더쿠: 110, 디시: 70, 네이버: 88, 트위터: 150 },
  { time: "22시", 더쿠: 85, 디시: 55, 네이버: 65, 트위터: 105 },
];

const MOCK_POSTS = [
  {
    id: 1, platform: "더쿠", title: "아이유 새 앨범 티저 나왔는데 미쳤다",
    author: "익명", time: "2분 전", views: 12540, comments: 342, likes: 1820,
    sentiment: 0.85, url: "#",
    content: "진짜 이번 컨셉 역대급인듯... 사진 보자마자 소름 돋았어. 3월 컴백 확정이래!",
    topComments: ["미쳤다 진짜 ㅠㅠ 기대된다", "아이유는 매번 기대 이상이야", "음원 1위 확정"]
  },
  {
    id: 2, platform: "디시인사이드", title: "아이유 이번 컴백 프로듀서 라인업 ㄷㄷ",
    author: "ㅇㅇ", time: "15분 전", views: 8320, comments: 156, likes: 445,
    sentiment: 0.72, url: "#",
    content: "이번에 박원이랑 콜라보한다는 소문 있음. 타이틀곡 프로듀싱은 제휘가 맡았다는 얘기도 있고",
    topComments: ["제휘면 믿고 듣는다", "아이유+박원 조합 미쳤다", "기대 폭발"]
  },
  {
    id: 3, platform: "트위터(X)", title: "#아이유컴백 트렌딩 1위",
    author: "@iu_lover_kr", time: "32분 전", views: 45200, comments: 2100, likes: 15800,
    sentiment: 0.92, url: "#",
    content: "전세계 트렌딩 1위 달성! 티저 공개 12시간만에 유튜브 조회수 500만 돌파",
    topComments: ["글로벌 아이유!", "음원차트 올킬 예약", "팬미팅도 해주세요 ㅠ"]
  },
  {
    id: 4, platform: "네이버 카페", title: "[정보] 아이유 콘서트 추가 공연 일정 유출?",
    author: "유애나♡", time: "1시간 전", views: 6780, comments: 89, likes: 312,
    sentiment: 0.65, url: "#",
    content: "잠실 주경기장 추가 공연 있다는 얘기가 돌고 있음. 아직 공식 확인은 안 됨",
    topComments: ["제발 사실이어라", "티켓팅 또 전쟁이겠네", "지방 공연도 해주세요"]
  },
  {
    id: 5, platform: "에펨코리아", title: "아이유 신곡 선공개 떡밥 정리",
    author: "익명", time: "2시간 전", views: 4210, comments: 67, likes: 189,
    sentiment: 0.58, url: "#",
    content: "현재까지 나온 정보 총정리. 타이틀곡 장르는 R&B 베이스, 뮤비 감독은 신우석",
    topComments: ["정리 감사합니다", "신우석 감독이면 영상미 보장", "선공개 언제?"]
  },
];

const MOCK_SENTIMENT = [
  { name: "긍정", value: 68, color: "#10b981" },
  { name: "중립", value: 22, color: "#6b7280" },
  { name: "부정", value: 10, color: "#ef4444" },
];

const MOCK_PLATFORM_STATS = [
  { platform: "트위터", posts: 150, sentiment: 0.82 },
  { platform: "더쿠", posts: 110, sentiment: 0.78 },
  { platform: "네이버", posts: 88, sentiment: 0.71 },
  { platform: "디시", posts: 70, sentiment: 0.55 },
  { platform: "에펨코리아", posts: 42, sentiment: 0.61 },
];

const MOCK_RELATED_KEYWORDS = [
  { keyword: "컴백", count: 245 },
  { keyword: "신곡", count: 198 },
  { keyword: "티저", count: 176 },
  { keyword: "음원차트", count: 134 },
  { keyword: "콘서트", count: 112 },
  { keyword: "뮤비", count: 98 },
  { keyword: "앨범", count: 87 },
  { keyword: "올킬", count: 76 },
];

const MOCK_ALERTS = [
  { id: 1, type: "spike", keyword: "아이유", message: "게시글 수 급증 (+215%)", time: "10분 전", level: "high" },
  { id: 2, type: "multi_platform", keyword: "아이유", message: "5개 플랫폼 동시 언급 증가", time: "25분 전", level: "high" },
  { id: 3, type: "viral", keyword: "뉴진스", message: "더쿠 게시글 조회수 5만 돌파", time: "1시간 전", level: "medium" },
  { id: 4, type: "sentiment_shift", keyword: "송강", message: "감성 점수 급변 (긍정→중립)", time: "3시간 전", level: "low" },
];

const DRAFT_EXAMPLE = `가수 아이유가 새 앨범 티저를 공개하며 화려한 컴백을 예고했다.

29일 공개된 티저 영상은 12시간 만에 유튜브 조회수 500만을 돌파했으며, 트위터에서는 '#아이유컴백' 해시태그가 전세계 트렌딩 1위를 기록했다.

온라인 커뮤니티에서도 뜨거운 반응이 이어지고 있다. 더쿠, 디시인사이드 등 주요 커뮤니티에서 관련 게시글이 평소 대비 215% 급증했으며, 전체 반응의 68%가 긍정적인 것으로 분석됐다.

팬들 사이에서는 "역대급 컨셉", "음원 1위 확정" 등의 반응이 주를 이루고 있으며, 이번 앨범의 타이틀곡은 R&B 장르 기반으로 알려졌다.

한편 잠실 주경기장 추가 콘서트 개최설도 돌고 있어, 팬들의 기대감이 더욱 높아지고 있다.`;

// ===== COMPONENTS =====

const PlatformBadge = ({ platform }) => {
  const colors = {
    "더쿠": "bg-purple-100 text-purple-700",
    "디시인사이드": "bg-blue-100 text-blue-700",
    "트위터(X)": "bg-sky-100 text-sky-700",
    "네이버 카페": "bg-green-100 text-green-700",
    "에펨코리아": "bg-orange-100 text-orange-700",
    "네이버 블로그": "bg-green-100 text-green-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[platform] || "bg-gray-100 text-gray-700"}`}>
      {platform}
    </span>
  );
};

const SentimentBar = ({ score }) => {
  const pct = ((score + 1) / 2) * 100;
  const color = score > 0.3 ? "#10b981" : score > -0.3 ? "#6b7280" : "#ef4444";
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs" style={{ color }}>{score > 0 ? "+" : ""}{score.toFixed(2)}</span>
    </div>
  );
};

const StatCard = ({ label, value, sub, icon, color = "blue" }) => {
  const bgColors = { blue: "bg-blue-50", green: "bg-green-50", red: "bg-red-50", purple: "bg-purple-50", amber: "bg-amber-50" };
  const textColors = { blue: "text-blue-600", green: "text-green-600", red: "text-red-600", purple: "text-purple-600", amber: "text-amber-600" };
  return (
    <div className={`${bgColors[color]} rounded-xl p-4`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-gray-500 text-sm">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <div className={`text-2xl font-bold ${textColors[color]}`}>{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
};

// ===== PAGES =====

const MonitoringPage = () => {
  const [keywords, setKeywords] = useState(MOCK_KEYWORDS);
  const [newKw, setNewKw] = useState("");
  const [selectedKeyword, setSelectedKeyword] = useState("아이유");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [expandedPost, setExpandedPost] = useState(null);

  useEffect(() => {
    if (!autoRefresh) return;
    const iv = setInterval(() => setLastUpdate(new Date()), 10000);
    return () => clearInterval(iv);
  }, [autoRefresh]);

  const addKeyword = () => {
    if (!newKw.trim()) return;
    setKeywords([...keywords, { id: Date.now(), keyword: newKw.trim(), category: "기타", active: true }]);
    setNewKw("");
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="활성 키워드" value={keywords.filter(k => k.active).length} sub="4개 플랫폼 모니터링 중" icon="🔍" color="blue" />
        <StatCard label="오늘 수집" value="1,247" sub="전일 대비 +32%" icon="📊" color="green" />
        <StatCard label="트렌드 알림" value="4" sub="2건 긴급" icon="🔔" color="red" />
        <StatCard label="마지막 수집" value={lastUpdate.toLocaleTimeString("ko")} sub={autoRefresh ? "자동 갱신 ON" : "자동 갱신 OFF"} icon="🔄" color="purple" />
      </div>

      {/* Alerts */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <span className="text-red-500">🚨</span> 실시간 알림
        </h3>
        <div className="space-y-2">
          {MOCK_ALERTS.map(alert => (
            <div key={alert.id} className={`flex items-center justify-between p-3 rounded-lg ${
              alert.level === "high" ? "bg-red-50 border border-red-200" :
              alert.level === "medium" ? "bg-amber-50 border border-amber-200" :
              "bg-gray-50 border border-gray-200"
            }`}>
              <div className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${
                  alert.level === "high" ? "bg-red-500 animate-pulse" :
                  alert.level === "medium" ? "bg-amber-500" : "bg-gray-400"
                }`} />
                <div>
                  <span className="font-medium text-sm">[{alert.keyword}]</span>
                  <span className="text-sm text-gray-600 ml-2">{alert.message}</span>
                </div>
              </div>
              <span className="text-xs text-gray-400">{alert.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Keyword Management */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">키워드 관리</h3>
        <div className="flex gap-2 mb-3">
          <input
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="새 키워드 입력..."
            value={newKw}
            onChange={e => setNewKw(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addKeyword()}
          />
          <button onClick={addKeyword} className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-600 transition">추가</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {keywords.map(kw => (
            <button
              key={kw.id}
              onClick={() => { setSelectedKeyword(kw.keyword); }}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                selectedKeyword === kw.keyword
                  ? "bg-blue-500 text-white"
                  : kw.active
                    ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    : "bg-gray-50 text-gray-400 line-through"
              }`}
            >
              {kw.keyword}
              <span className="ml-1 text-xs opacity-60">{kw.category}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Trend Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800">"{selectedKeyword}" 24시간 언급 추이</h3>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">자동 갱신</label>
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`w-10 h-5 rounded-full transition relative ${autoRefresh ? "bg-blue-500" : "bg-gray-300"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition ${autoRefresh ? "left-5" : "left-0.5"}`} />
            </button>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={MOCK_TREND_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            <Line type="monotone" dataKey="더쿠" stroke="#8b5cf6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="디시" stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="네이버" stroke="#10b981" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="트위터" stroke="#0ea5e9" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-2">
          {[{n:"더쿠",c:"#8b5cf6"},{n:"디시",c:"#3b82f6"},{n:"네이버",c:"#10b981"},{n:"트위터",c:"#0ea5e9"}].map(l => (
            <div key={l.n} className="flex items-center gap-1 text-xs text-gray-600">
              <span className="w-3 h-1 rounded" style={{backgroundColor:l.c}} />{l.n}
            </div>
          ))}
        </div>
      </div>

      {/* Collected Posts */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">수집된 게시글 (최신순)</h3>
        <div className="space-y-2">
          {MOCK_POSTS.map(post => (
            <div key={post.id} className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition cursor-pointer" onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <PlatformBadge platform={post.platform} />
                    <span className="text-xs text-gray-400">{post.time}</span>
                  </div>
                  <h4 className="font-medium text-gray-800 text-sm">{post.title}</h4>
                  {expandedPost === post.id && (
                    <div className="mt-2 space-y-2">
                      <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{post.content}</p>
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">주요 댓글:</p>
                        {post.topComments.map((c, i) => (
                          <p key={i} className="text-xs text-gray-500 pl-2 border-l-2 border-gray-200 mb-1">"{c}"</p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 ml-4 text-xs text-gray-400 flex-shrink-0">
                  <span>👁 {post.views.toLocaleString()}</span>
                  <span>💬 {post.comments}</span>
                  <span>❤️ {post.likes.toLocaleString()}</span>
                  <SentimentBar score={post.sentiment} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AnalysisPage = () => {
  const [selectedKeyword] = useState("아이유");

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="총 게시글" value="460" sub="최근 24시간" icon="📝" color="blue" />
        <StatCard label="평균 감성" value="+0.72" sub="긍정적" icon="😊" color="green" />
        <StatCard label="트렌드 점수" value="8.5/10" sub="매우 핫함" icon="🔥" color="red" />
        <StatCard label="관련 키워드" value="8개" sub="자동 감지" icon="🏷" color="purple" />
      </div>

      {/* Sentiment Pie + Platform Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-gray-800 mb-3">"{selectedKeyword}" 감성 분석</h3>
          <div className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={MOCK_SENTIMENT} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" label={({ name, value }) => `${name} ${value}%`}>
                  {MOCK_SENTIMENT.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-1">
            {MOCK_SENTIMENT.map(s => (
              <div key={s.name} className="flex items-center gap-1 text-xs">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="text-gray-600">{s.name} {s.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-gray-800 mb-3">플랫폼별 게시글 수</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={MOCK_PLATFORM_STATS} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="platform" tick={{ fontSize: 11 }} width={70} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="posts" fill="#6366f1" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Related Keywords */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">연관 키워드 (자동 감지)</h3>
        <div className="flex flex-wrap gap-2">
          {MOCK_RELATED_KEYWORDS.map(kw => {
            const size = kw.count > 200 ? "text-lg px-4 py-2" : kw.count > 100 ? "text-base px-3 py-1.5" : "text-sm px-2.5 py-1";
            const opacity = Math.min(1, 0.4 + (kw.count / 300));
            return (
              <span key={kw.keyword} className={`${size} rounded-full font-medium bg-indigo-50 text-indigo-700 border border-indigo-200`} style={{ opacity }}>
                {kw.keyword} <span className="text-xs text-indigo-400">({kw.count})</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Platform Sentiment Comparison */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">플랫폼별 감성 비교</h3>
        <div className="space-y-3">
          {MOCK_PLATFORM_STATS.map(p => (
            <div key={p.platform} className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700 w-20">{p.platform}</span>
              <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${((p.sentiment + 1) / 2) * 100}%`,
                    backgroundColor: p.sentiment > 0.7 ? "#10b981" : p.sentiment > 0.4 ? "#f59e0b" : "#6b7280",
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                  {p.sentiment > 0 ? "+" : ""}{p.sentiment.toFixed(2)}
                </span>
              </div>
              <span className="text-xs text-gray-400 w-16 text-right">{p.posts}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const GeneratorPage = () => {
  const [step, setStep] = useState(0); // 0: config, 1: generating, 2: result
  const [template, setTemplate] = useState("standard");
  const [draft, setDraft] = useState("");
  const [titles, setTitles] = useState([]);
  const [selectedTitle, setSelectedTitle] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [editedDraft, setEditedDraft] = useState("");

  const generate = () => {
    setStep(1);
    setTimeout(() => {
      setDraft(DRAFT_EXAMPLE);
      setEditedDraft(DRAFT_EXAMPLE);
      setTitles([
        "아이유, 새 앨범 티저 공개에 팬들 '열광'...커뮤니티 뜨겁게 달궈",
        "아이유 컴백 예고에 온라인 반응 폭발, 트위터 전세계 1위",
        "'역시 아이유'...티저 12시간 만에 유튜브 500만뷰 돌파"
      ]);
      setStep(2);
    }, 3000);
  };

  if (step === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">기사 초안 생성</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">대상 키워드</label>
              <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option>아이유 (트렌드 점수: 8.5)</option>
                <option>뉴진스 (트렌드 점수: 6.2)</option>
                <option>송강 (트렌드 점수: 4.1)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">기사 템플릿</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "standard", name: "일반 기사", desc: "커뮤니티 반응 중심", icon: "📰" },
                  { id: "breaking", name: "속보", desc: "핵심 팩트 중심", icon: "🚨" },
                  { id: "roundup", name: "종합 정리", desc: "다각도 시각", icon: "📋" },
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTemplate(t.id)}
                    className={`p-3 rounded-lg border text-left transition ${
                      template === t.id ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="text-xl mb-1">{t.icon}</div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-gray-400">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">데이터 소스</label>
              <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
                <p>수집된 게시글 <strong>460건</strong> | 분석 완료 | 감성 평균 <strong>+0.72</strong></p>
                <p className="text-xs text-gray-400 mt-1">더쿠 110건, 트위터 150건, 네이버 88건, 디시 70건, 에펨 42건</p>
              </div>
            </div>

            <button
              onClick={generate}
              className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white py-3 rounded-lg font-medium hover:from-blue-600 hover:to-indigo-700 transition shadow-lg"
            >
              기사 초안 생성하기
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 border-4 border-blue-200 rounded-full" />
            <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin" />
          </div>
          <div>
            <p className="font-medium text-gray-800">기사 초안 생성 중...</p>
            <div className="text-sm text-gray-500 mt-2 space-y-1">
              <p className="text-blue-500">✓ 수집 데이터 분석 완료</p>
              <p className="text-blue-500">✓ 감성 분석 결과 반영</p>
              <p className="animate-pulse">⟳ Claude API로 초안 작성 중...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Selection */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">제목 후보 (클릭하여 선택)</h3>
        <div className="space-y-2">
          {titles.map((t, i) => (
            <button
              key={i}
              onClick={() => setSelectedTitle(i)}
              className={`w-full text-left p-3 rounded-lg border transition text-sm ${
                selectedTitle === i ? "border-blue-500 bg-blue-50 font-medium" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span className="text-gray-400 mr-2">#{i + 1}</span> {t}
            </button>
          ))}
        </div>
      </div>

      {/* Draft Content */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-800">기사 본문</h3>
          <div className="flex gap-2">
            <button
              onClick={() => { setEditMode(!editMode); }}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition ${
                editMode ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {editMode ? "✏️ 편집 중" : "✏️ 편집"}
            </button>
            <button className="px-3 py-1 rounded-lg text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition">
              📋 복사
            </button>
            <button
              onClick={() => setStep(0)}
              className="px-3 py-1 rounded-lg text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
            >
              🔄 재생성
            </button>
          </div>
        </div>

        {editMode ? (
          <textarea
            className="w-full h-64 border border-amber-300 rounded-lg p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            value={editedDraft}
            onChange={e => setEditedDraft(e.target.value)}
          />
        ) : (
          <div className="bg-gray-50 rounded-lg p-4 text-sm leading-relaxed text-gray-700 whitespace-pre-line">
            {editedDraft}
          </div>
        )}

        <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
          <span>글자 수: {editedDraft.length}자 | 약 {Math.ceil(editedDraft.length / 500)}분 읽기</span>
          <span>템플릿: 일반 기사 | 소스: 5개 플랫폼 460건</span>
        </div>
      </div>

      {/* Sources */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">참고 소스</h3>
        <div className="space-y-2">
          {MOCK_POSTS.slice(0, 3).map(post => (
            <div key={post.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
              <div className="flex items-center gap-2">
                <PlatformBadge platform={post.platform} />
                <span className="text-gray-700">{post.title}</span>
              </div>
              <span className="text-xs text-gray-400">👁 {post.views.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ===== MAIN APP =====
export default function CelebPulse() {
  const [page, setPage] = useState("monitoring");
  const [collectingAnim, setCollectingAnim] = useState(false);

  const pages = [
    { id: "monitoring", label: "모니터링", icon: "📡" },
    { id: "analysis", label: "분석", icon: "📊" },
    { id: "generator", label: "기사 생성", icon: "✍️" },
  ];

  const simulateCollect = () => {
    setCollectingAnim(true);
    setTimeout(() => setCollectingAnim(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">CP</div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">CelebPulse</h1>
              <p className="text-xs text-gray-400">연예 뉴스 수집/분석 도구</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={simulateCollect}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                collectingAnim
                  ? "bg-green-100 text-green-700"
                  : "bg-blue-500 text-white hover:bg-blue-600"
              }`}
              disabled={collectingAnim}
            >
              {collectingAnim ? (
                <>
                  <span className="animate-spin">⟳</span> 수집 중...
                </>
              ) : (
                <>▶ 수집 시작</>
              )}
            </button>
            <div className="flex items-center gap-1 px-2 py-1 bg-green-50 rounded-lg">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-green-700">연결됨</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto flex gap-1 px-4">
          {pages.map(p => (
            <button
              key={p.id}
              onClick={() => setPage(p.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                page === p.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        {page === "monitoring" && <MonitoringPage />}
        {page === "analysis" && <AnalysisPage />}
        {page === "generator" && <GeneratorPage />}
      </div>
    </div>
  );
}
