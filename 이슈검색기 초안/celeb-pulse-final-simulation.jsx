import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const CelebPulseFinal = () => {
  const [activeTab, setActiveTab] = useState('search');
  const [category, setCategory] = useState('연예');
  const [selectedKeyword, setSelectedKeyword] = useState('아이유');
  const [monitoringSubTab, setMonitoringSubTab] = useState('new');
  const [editMode, setEditMode] = useState(false);
  const [articleTemplate, setArticleTemplate] = useState('일반기사');
  const [generatedArticle, setGeneratedArticle] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Mock 데이터: 실시간 검색순위
  const searchRankings = {
    네이트: ['아이유', '뉴진스', '송강', '강남 묻지마 폭행', '에스파', '유명 유튜버 사기 혐의', '아이유 신곡', '뉴진스 컴백', 'XX대학 입시비리 논란', '트렌드'],
    네이버: ['뉴진스', '아이유', '에스파', '송강', '강남 묻지마 폭행', 'XX대학 입시비리 논란', '뉴진스 뮤직비디오', '아이유 콘서트', '유명 유튜버 사기 혐의', '연예뉴스'],
    다음: ['강남 묻지마 폭행', '아이유', '뉴진스', 'XX대학 입시비리 논란', '송강', '에스파', '유명 유튜버 사기 혐의', '범죄소식', '뉴진스 앨범', '아이유 드라마'],
    Google: ['아이유', 'NewJeans', '송강', '강남 폭행', '유명 유튜버 논란', '에스파', '미세먼지', 'K-pop', '한국연예뉴스', '사회이슈'],
    ZUM: ['뉴진스', '아이유', '강남 폭행', '에스파', '송강', 'XX대학 비리', '유명 유튜버', '드라마 시청률', '영화개봉', '스포츠'],
    'Signal.bz': ['아이유', '뉴진스', '강남 사건', 'XX대학 입시비리', '유명 유튜버 사기', '송강', '에스파 활동', '범죄뉴스', '연예가십', '스타정보']
  };

  // 다중 포털 감지 로직
  const detectMultiPortal = () => {
    const keywordCounts = {};
    Object.values(searchRankings).forEach(rankings => {
      rankings.forEach(keyword => {
        keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
      });
    });
    return Object.entries(keywordCounts)
      .filter(([_, count]) => count >= 2)
      .map(([keyword, _]) => keyword);
  };

  const multiPortalKeywords = detectMultiPortal();

  // Mock 데이터: 실시간 모니터링
  const monitoringData = {
    연예: {
      new: [
        { id: 1, time: '2026-03-29 14:23', platform: '네이버블로그', title: '아이유 신곡 티저 공개!', keywords: ['아이유', '신곡'] },
        { id: 2, time: '2026-03-29 14:18', platform: '인스타그램', title: '뉴진스 뮤직비디오 촬영장 현장', keywords: ['뉴진스', '뮤직비디오'] },
        { id: 3, time: '2026-03-29 14:12', platform: '트위터', title: '송강 드라마 출연 확정!', keywords: ['송강', '드라마'] },
        { id: 4, time: '2026-03-29 14:05', platform: 'YouTube', title: '에스파 콘서트 티켓 오픈', keywords: ['에스파', '콘서트'] },
        { id: 5, time: '2026-03-29 13:58', platform: '인스타그램', title: '아이유 생일 축하 이벤트', keywords: ['아이유', '생일'] },
      ],
      top: [
        { rank: 1, platform: '네이버', title: '뉴진스 신앨범 첫주 판매량 돌파', views: 125430, comments: 2341, sentiment: 85 },
        { rank: 2, platform: '다음', title: '아이유 콘서트 예매 완판', views: 98765, comments: 1856, sentiment: 92 },
        { rank: 3, platform: '네이트', title: '송강 로맨스 드라마 시청률 신기록', views: 87234, comments: 1543, sentiment: 88 },
        { rank: 4, platform: 'ZUM', title: '에스파 해외 투어 성공적 개최', views: 76543, comments: 1234, sentiment: 90 },
        { rank: 5, platform: '구글', title: '아이유 음악방송 1위 달성', views: 65432, comments: 987, sentiment: 87 },
      ]
    },
    사회이슈: {
      new: [
        { id: 1, time: '2026-03-29 14:25', platform: '뉴스', title: '강남 묻지마 폭행 용의자 검거 임박', keywords: ['강남 폭행', '검거'] },
        { id: 2, time: '2026-03-29 14:19', platform: '커뮤니티', title: 'XX대학 입시비리 추가 의혹 제기', keywords: ['XX대학', '입시비리'] },
        { id: 3, time: '2026-03-29 14:08', platform: '뉴스', title: '유명 유튜버 사기 혐의로 수사', keywords: ['유튜버', '사기'] },
        { id: 4, time: '2026-03-29 13:52', platform: '커뮤니티', title: '강남역 CCTV 영상 분석 결과 공개', keywords: ['강남 폭행', 'CCTV'] },
        { id: 5, time: '2026-03-29 13:40', platform: '뉴스', title: 'XX대학 총장 긴급 입장 발표 예정', keywords: ['XX대학', '총장'] },
      ],
      top: [
        { rank: 1, platform: '뉴스', title: '강남 폭행 용의자 신상 공개..국민 분노', views: 342156, comments: 5632, sentiment: 15 },
        { rank: 2, platform: '뉴스', title: 'XX대학 입시비리 추이 어디까지...감시 기관 발표', views: 298765, comments: 4521, sentiment: 28 },
        { rank: 3, platform: '커뮤니티', title: '유명 유튜버 사기 피해자 모임 결성', views: 187543, comments: 3421, sentiment: 20 },
        { rank: 4, platform: '뉴스', title: '강남역 CCTV 논의...개인정보 vs 안전', views: 156234, comments: 2876, sentiment: 45 },
        { rank: 5, platform: '뉴스', title: '교육부 "XX대학 행정조치 검토 중"', views: 134567, comments: 2134, sentiment: 52 },
      ]
    }
  };

  // Mock 데이터: 키워드별 메트릭
  const keywordMetrics = {
    아이유: {
      mentionRate: 78,
      confirmRate: 85,
      hourlyData: [
        { time: '10:00', mention: 62 },
        { time: '11:00', mention: 71 },
        { time: '12:00', mention: 75 },
        { time: '13:00', mention: 78 },
        { time: '14:00', mention: 78 }
      ],
      sourceData: [
        { source: '공식발표', value: 85 },
        { source: '언론보도', value: 78 },
        { source: '커뮤니티', value: 65 },
        { source: '루머', value: 15 }
      ],
      relatedKeywords: [
        { keyword: '신곡', mention: 72 },
        { keyword: '콘서트', mention: 68 },
        { keyword: '드라마', mention: 55 }
      ],
      platformData: [
        { platform: '네이버', percentage: 28 },
        { platform: '트위터', percentage: 24 },
        { platform: '인스타그램', percentage: 22 },
        { platform: '유튜브', percentage: 18 },
        { platform: '커뮤니티', percentage: 8 }
      ]
    },
    뉴진스: {
      mentionRate: 82,
      confirmRate: 88,
      hourlyData: [
        { time: '10:00', mention: 65 },
        { time: '11:00', mention: 73 },
        { time: '12:00', mention: 79 },
        { time: '13:00', mention: 82 },
        { time: '14:00', mention: 82 }
      ],
      sourceData: [
        { source: '공식발표', value: 88 },
        { source: '언론보도', value: 82 },
        { source: '커뮤니티', value: 72 },
        { source: '루머', value: 10 }
      ],
      relatedKeywords: [
        { keyword: '뮤직비디오', mention: 79 },
        { keyword: '앨범', mention: 75 },
        { keyword: '콘서트', mention: 68 }
      ],
      platformData: [
        { platform: '네이버', percentage: 32 },
        { platform: '인스타그램', percentage: 26 },
        { platform: '트위터', percentage: 20 },
        { platform: '유튜브', percentage: 16 },
        { platform: '커뮤니티', percentage: 6 }
      ]
    },
    강남폭행: {
      mentionRate: 91,
      confirmRate: 82,
      hourlyData: [
        { time: '10:00', mention: 45 },
        { time: '11:00', mention: 68 },
        { time: '12:00', mention: 85 },
        { time: '13:00', mention: 89 },
        { time: '14:00', mention: 91 }
      ],
      sourceData: [
        { source: '공식발표', value: 82 },
        { source: '언론보도', value: 88 },
        { source: '커뮤니티', value: 78 },
        { source: '루머', value: 35 }
      ],
      relatedKeywords: [
        { keyword: 'CCTV', mention: 76 },
        { keyword: '용의자', mention: 82 },
        { keyword: '안전', mention: 68 }
      ],
      platformData: [
        { platform: '뉴스', percentage: 45 },
        { platform: '커뮤니티', percentage: 28 },
        { platform: '트위터', percentage: 18 },
        { platform: '유튜브', percentage: 6 },
        { platform: '기타', percentage: 3 }
      ]
    },
    'XX대학비리': {
      mentionRate: 65,
      confirmRate: 48,
      hourlyData: [
        { time: '10:00', mention: 38 },
        { time: '11:00', mention: 52 },
        { time: '12:00', mention: 60 },
        { time: '13:00', mention: 64 },
        { time: '14:00', mention: 65 }
      ],
      sourceData: [
        { source: '공식발표', value: 48 },
        { source: '언론보도', value: 62 },
        { source: '커뮤니티', value: 71 },
        { source: '루머', value: 52 }
      ],
      relatedKeywords: [
        { keyword: '입시', mention: 58 },
        { keyword: '비리', mention: 68 },
        { keyword: '조사', mention: 45 }
      ],
      platformData: [
        { platform: '뉴스', percentage: 35 },
        { platform: '커뮤니티', percentage: 42 },
        { platform: '트위터', percentage: 15 },
        { platform: '유튜브', percentage: 5 },
        { platform: '기타', percentage: 3 }
      ]
    },
    유명유튜버사기: {
      mentionRate: 58,
      confirmRate: 22,
      hourlyData: [
        { time: '10:00', mention: 32 },
        { time: '11:00', mention: 45 },
        { time: '12:00', mention: 52 },
        { time: '13:00', mention: 56 },
        { time: '14:00', mention: 58 }
      ],
      sourceData: [
        { source: '공식발표', value: 22 },
        { source: '언론보도', value: 35 },
        { source: '커뮤니티', value: 68 },
        { source: '루머', value: 78 }
      ],
      relatedKeywords: [
        { keyword: '피해', mention: 65 },
        { keyword: '환불', mention: 52 },
        { keyword: '신고', mention: 48 }
      ],
      platformData: [
        { platform: '커뮤니티', percentage: 56 },
        { platform: '유튜브', percentage: 22 },
        { platform: '트위터', percentage: 16 },
        { platform: '뉴스', percentage: 4 },
        { platform: '기타', percentage: 2 }
      ]
    }
  };

  const getMetric = (keyword) => {
    const keywordMap = {
      '아이우': 'I' // 아이유 저장됨
    };
    return keywordMetrics[keyword] || keywordMetrics['아이유'];
  };

  const metrics = getMetric(selectedKeyword);

  const getConfirmRateColor = (rate) => {
    if (rate >= 70) return 'text-green-600 bg-green-50';
    if (rate >= 40) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfirmRateLabel = (rate) => {
    if (rate >= 70) return '기사 가능';
    if (rate >= 40) return '추가 확인';
    return '보류';
  };

  const handleGenerateArticle = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const templates = {
        일반기사: {
          titles: [
            `"${selectedKeyword}" 최신 소식... 업계 주목`,
            `${selectedKeyword} 관련 이슈, 누리꾼 관심 집중`,
            `${selectedKeyword} 언급률 78% 돌파... 화제의 중심`
          ],
          content: `최근 ${selectedKeyword}에 대한 온라인상의 관심이 높아지고 있다. 각 포털의 실시간 검색 순위에서도 상위권을 차지하고 있으며, 누리꾼들의 참여도 활발한 상황이다.\n\n현재까지의 분석에 따르면, ${selectedKeyword}와 관련된 언급률은 78%에 달하고 있으며, 확인율은 85%로 매우 높은 편이다. 이는 관련 정보에 대한 신뢰도가 높다는 것을 의미한다.\n\n업계 관계자는 "${selectedKeyword}가 앞으로도 계속 화제가 될 것 같다"고 예측했다.`
        },
        속보: {
          titles: [
            `[속보] ${selectedKeyword} 새로운 전개`,
            `${selectedKeyword} 관련 급속전개...상황 진행중`,
            `[긴급] ${selectedKeyword} 관련 소식 입수`
          ],
          content: `[속보] 방금 입수된 정보에 따르면 ${selectedKeyword}와 관련하여 새로운 상황이 전개되고 있다.\n\n현재 각 포털의 실시간 검색 순위에서 ${selectedKeyword}는 상위권을 차지하고 있으며, 관련 글들이 빠르게 증가하는 중이다.\n\n온라인상에서의 언급률도 급증하고 있는 상황이며, 더 자세한 내용은 계속 업데이트될 예정이다. 본지는 상황의 전개를 계속 추적할 예정이다.`
        },
        종합정리: {
          titles: [
            `${selectedKeyword} 종합 정리... A부터 Z까지`,
            `${selectedKeyword} 완벽 이해하기... 주요 포인트 정리`,
            `${selectedKeyword} 궁금한 점 한번에 해결`
          ],
          content: `${selectedKeyword}에 대해 지금까지 나온 주요 정보를 종합적으로 정리해본다.\n\n[온라인 반응]\n각 포털의 실시간 검색 순위에서 ${selectedKeyword}는 꾸준히 상위권을 기록하고 있다. 네이버, 다음, 네이트 등 주요 포털 모두에서 관심도가 높은 상황이다.\n\n[신뢰도 분석]\n현재까지의 정보 신뢰도는 85%로 평가되고 있다. 공식 발표와 언론 보도를 중심으로 한 정보가 주요 출처이다.\n\n[앞으로의 전망]\n${selectedKeyword}는 앞으로도 지속적인 관심 대상이 될 것으로 예상된다.`
        },
        사건사고: {
          titles: [
            `${selectedKeyword} 사건 전말...경찰 수사 본격화`,
            `${selectedKeyword} 관련 용의자 검거 임박`,
            `${selectedKeyword} 사건, 어디까지 알려졌나`
          ],
          content: `${selectedKeyword}와 관련된 사건이 큰 관심을 모으고 있다.\n\n[사건 개요]\n${selectedKeyword}는 현재 온라인에서 가장 주목받고 있는 이슈 중 하나로, 각 포털의 실시간 검색 순위에서도 상위권을 기록하고 있다.\n\n[수사 현황]\n관련 기관에서 현재 수사를 진행 중이며, 추가적인 전개가 예상되고 있다.\n\n[온라인 반응]\n온라인상에서는 관련 이슈에 대해 활발한 논의가 이어지고 있으며, 각종 커뮤니티와 소셜 미디어에서 관심도가 높은 상황이다.`
        }
      };

      setGeneratedArticle({
        titles: templates[articleTemplate].titles,
        content: templates[articleTemplate].content,
        sources: [
          '네이버 검색 추이',
          '다음 실시간 순위',
          '트위터 트렌드',
          '커뮤니티 분석',
          '언론 보도 종합'
        ]
      });
      setIsGenerating(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* 헤더 */}
      <header className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6 shadow-xl">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold">📊 CelebPulse v3 (최종)</h1>
          <p className="text-blue-100 mt-2">실시간 연예·사회이슈 모니터링 플랫폼</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {/* 탭 네비게이션 */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { id: 'search', label: '🔍 실시간 검색순위 통합' },
            { id: 'monitoring', label: '📡 실시간 모니터링' },
            { id: 'metrics', label: '📈 키워드 분석' },
            { id: 'article', label: '✍️ 기사 초안 생성' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 탭 1: 실시간 검색순위 통합 */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            {/* 카테고리 필터 */}
            <div className="flex gap-3">
              {['연예', '사회이슈'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-6 py-2 rounded-lg font-semibold transition ${
                    category === cat
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* 검색순위 카드 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {Object.entries(searchRankings).map(([portal, rankings]) => (
                <div
                  key={portal}
                  className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-lg p-6 shadow-lg border border-slate-600"
                >
                  <h3 className="text-xl font-bold mb-4 text-blue-300">{portal}</h3>
                  <div className="space-y-2">
                    {rankings.slice(0, 10).map((keyword, idx) => {
                      const isMulti = multiPortalKeywords.includes(keyword);
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            setSelectedKeyword(keyword);
                            setActiveTab('metrics');
                          }}
                          className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition ${
                            isMulti
                              ? 'bg-red-600 hover:bg-red-700 shadow-md'
                              : 'bg-slate-600 hover:bg-slate-500'
                          }`}
                        >
                          <span className="font-bold text-lg w-8 text-center">{idx + 1}</span>
                          <span className="flex-1 text-sm">{keyword}</span>
                          {isMulti && <span className="text-xs bg-yellow-400 text-black px-2 py-1 rounded font-bold">🔥 다중포털</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 탭 2: 실시간 모니터링 */}
        {activeTab === 'monitoring' && (
          <div className="space-y-6">
            {/* 카테고리 선택 */}
            <div className="flex gap-3">
              {['연예', '사회이슈'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-6 py-2 rounded-lg font-semibold transition ${
                    category === cat
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* 모니터링 하위 탭 */}
            <div className="flex gap-2">
              {[
                { id: 'new', label: '⏰ 실시간 새글' },
                { id: 'top', label: '⭐ 실시간 조회 상위' }
              ].map(subtab => (
                <button
                  key={subtab.id}
                  onClick={() => setMonitoringSubTab(subtab.id)}
                  className={`px-4 py-2 rounded-lg font-semibold transition ${
                    monitoringSubTab === subtab.id
                      ? 'bg-cyan-600 text-white shadow-lg'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {subtab.label}
                </button>
              ))}
            </div>

            {/* 새글 목록 */}
            {monitoringSubTab === 'new' && (
              <div className="space-y-3">
                {monitoringData[category].new.map(item => (
                  <div
                    key={item.id}
                    className="bg-gradient-to-r from-slate-700 to-slate-800 rounded-lg p-4 border-l-4 border-blue-500 shadow-lg hover:shadow-xl transition animate-pulse"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-xs text-slate-400">🕐 {item.time}</p>
                        <span className="inline-block bg-purple-600 text-xs px-3 py-1 rounded-full mt-1">
                          {item.platform}
                        </span>
                      </div>
                    </div>
                    <p className="font-bold text-lg mt-2">{item.title}</p>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {item.keywords.map(kw => (
                        <span key={kw} className="bg-slate-600 text-xs px-2 py-1 rounded">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 조회 상위 목록 */}
            {monitoringSubTab === 'top' && (
              <div className="space-y-3">
                {monitoringData[category].top.map(item => (
                  <div key={item.rank} className="bg-slate-700 rounded-lg p-4 shadow-lg hover:shadow-xl transition">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold text-blue-400 w-8 text-center">{item.rank}</span>
                        <span className="bg-indigo-600 text-xs px-3 py-1 rounded-full">{item.platform}</span>
                      </div>
                    </div>
                    <p className="font-bold text-lg">{item.title}</p>
                    <div className="flex items-center gap-6 mt-3 text-sm text-slate-400">
                      <span>👁️ {item.views.toLocaleString()} 조회</span>
                      <span>💬 {item.comments.toLocaleString()} 댓글</span>
                    </div>
                    <div className="mt-3 bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          item.sentiment >= 80
                            ? 'bg-green-500'
                            : item.sentiment >= 50
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${item.sentiment}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">감정 지수: {item.sentiment}%</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 탭 3: 키워드 언급률 + 확인율 */}
        {activeTab === 'metrics' && (
          <div className="space-y-6">
            {/* 키워드 선택 */}
            <div>
              <label className="block text-sm font-semibold mb-2">📌 키워드 선택</label>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {['아이유', '뉴진스', '송강', '에스파', '강남폭행', 'XX대학비리', '유명유튜버사기'].map(kw => (
                  <button
                    key={kw}
                    onClick={() => setSelectedKeyword(kw)}
                    className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                      selectedKeyword === kw
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>

            {/* 주요 게이지 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 언급률 */}
              <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
                <h3 className="text-lg font-bold mb-4 text-blue-300">💭 언급률</h3>
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="8"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="8"
                        strokeDasharray={`${(metrics.mentionRate / 100) * 282.7} 282.7`}
                        strokeLinecap="round"
                        transform="rotate(-90 50 50)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl font-bold">{metrics.mentionRate}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 확인율 */}
              <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
                <h3 className="text-lg font-bold mb-4 text-green-300">✓ 확인율</h3>
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="8"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke={
                          metrics.confirmRate >= 70
                            ? '#22c55e'
                            : metrics.confirmRate >= 40
                            ? '#eab308'
                            : '#ef4444'
                        }
                        strokeWidth="8"
                        strokeDasharray={`${(metrics.confirmRate / 100) * 282.7} 282.7`}
                        strokeLinecap="round"
                        transform="rotate(-90 50 50)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl font-bold">{metrics.confirmRate}%</span>
                    </div>
                  </div>
                </div>
                <div
                  className={`mt-4 p-3 rounded-lg text-center font-bold ${getConfirmRateColor(
                    metrics.confirmRate
                  )}`}
                >
                  {getConfirmRateLabel(metrics.confirmRate)}
                </div>
              </div>
            </div>

            {/* 시간대별 언급률 추이 */}
            <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
              <h3 className="text-lg font-bold mb-4 text-blue-300">📊 시간대별 언급률 추이</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={metrics.hourlyData}>
                  <defs>
                    <linearGradient id="colorMention" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="time" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="mention"
                    stroke="#3b82f6"
                    fillOpacity={1}
                    fill="url(#colorMention)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* 출처별 확인율 분석 */}
            <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
              <h3 className="text-lg font-bold mb-4 text-purple-300">🔍 출처별 확인율 분석</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={metrics.sourceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="source" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* 연관 키워드 동시 언급률 */}
            <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
              <h3 className="text-lg font-bold mb-4 text-cyan-300">🔗 연관 키워드 동시 언급률</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={metrics.relatedKeywords}
                  layout="vertical"
                  margin={{ left: 120 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis type="category" dataKey="keyword" stroke="#94a3b8" width={110} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Bar dataKey="mention" fill="#06b6d4" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* 플랫폼별 언급 분포 */}
            <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
              <h3 className="text-lg font-bold mb-4 text-yellow-300">📱 플랫폼별 언급 분포</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={metrics.platformData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="platform" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Bar dataKey="percentage" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 탭 4: 기사 초안 생성 */}
        {activeTab === 'article' && (
          <div className="space-y-6">
            {/* 옵션 선택 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-700 rounded-lg p-6 shadow-lg">
              {/* 카테고리 선택 */}
              <div>
                <label className="block text-sm font-semibold mb-2">📁 카테고리</label>
                <div className="flex gap-2">
                  {['연예', '사회이슈'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                        category === cat
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* 키워드 선택 */}
              <div>
                <label className="block text-sm font-semibold mb-2">🔍 키워드</label>
                <select
                  value={selectedKeyword}
                  onChange={e => setSelectedKeyword(e.target.value)}
                  className="w-full bg-slate-600 text-white rounded-lg px-3 py-2 text-sm border border-slate-500 focus:outline-none focus:border-blue-500"
                >
                  {['아이유', '뉴진스', '송강', '에스파', '강남폭행', 'XX대학비리', '유명유튜버사기'].map(kw => (
                    <option key={kw} value={kw}>
                      {kw}
                    </option>
                  ))}
                </select>
              </div>

              {/* 템플릿 선택 */}
              <div>
                <label className="block text-sm font-semibold mb-2">📋 템플릿</label>
                <select
                  value={articleTemplate}
                  onChange={e => setArticleTemplate(e.target.value)}
                  className="w-full bg-slate-600 text-white rounded-lg px-3 py-2 text-sm border border-slate-500 focus:outline-none focus:border-blue-500"
                >
                  {['일반기사', '속보', '종합정리', '사건사고'].map(tmpl => (
                    <option key={tmpl} value={tmpl}>
                      {tmpl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 생성 버튼 */}
            <button
              onClick={handleGenerateArticle}
              disabled={isGenerating}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-600 disabled:to-slate-600 text-white font-bold py-3 rounded-lg transition shadow-lg"
            >
              {isGenerating ? '🔄 생성 중...' : '✨ 기사 초안 생성'}
            </button>

            {/* 생성된 기사 */}
            {generatedArticle && (
              <div className="space-y-6">
                {/* 제목 후보 */}
                <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
                  <h3 className="text-lg font-bold mb-4 text-blue-300">📌 제목 후보</h3>
                  <div className="space-y-2">
                    {generatedArticle.titles.map((title, idx) => (
                      <button
                        key={idx}
                        className="w-full text-left bg-slate-600 hover:bg-slate-500 rounded-lg px-4 py-3 transition text-sm"
                      >
                        {idx + 1}. {title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 확인율 경고 */}
                {metrics.confirmRate < 70 && (
                  <div
                    className={`rounded-lg p-4 border-l-4 ${
                      metrics.confirmRate < 40
                        ? 'bg-red-900 border-red-500 text-red-200'
                        : 'bg-yellow-900 border-yellow-500 text-yellow-200'
                    }`}
                  >
                    <p className="font-bold">
                      {metrics.confirmRate < 40
                        ? '⚠️ 주의: 확인율이 매우 낮습니다 (20%)'
                        : '⚠️ 확인: 추가 검증이 필요합니다 (48%)'}
                    </p>
                    <p className="text-sm mt-1">
                      {metrics.confirmRate < 40
                        ? '루머나 확인되지 않은 정보 비중이 높으므로 보도 전 충분한 검증이 필요합니다.'
                        : '신뢰도가 중간 수준이므로 추가 확인 후 보도를 권장합니다.'}
                    </p>
                  </div>
                )}

                {/* 본문 */}
                <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-green-300">📰 본문 초안</h3>
                    <button
                      onClick={() => setEditMode(!editMode)}
                      className="text-xs bg-slate-600 hover:bg-slate-500 px-3 py-1 rounded transition"
                    >
                      {editMode ? '✓ 완료' : '✏️ 편집'}
                    </button>
                  </div>
                  <div className={`${editMode ? 'bg-slate-600' : 'bg-slate-800'} rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap`}>
                    {generatedArticle.content}
                  </div>
                </div>

                {/* 참고 소스 */}
                <div className="bg-slate-700 rounded-lg p-6 shadow-lg">
                  <h3 className="text-lg font-bold mb-4 text-purple-300">📚 참고 소스</h3>
                  <ul className="space-y-2 text-sm">
                    {generatedArticle.sources.map((source, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-300">
                        <span className="text-blue-400 mt-1">•</span>
                        <span>{source}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default CelebPulseFinal;
