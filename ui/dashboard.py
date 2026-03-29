"""
CelebPulse FINAL - Streamlit 대시보드
실행: streamlit run ui/dashboard.py
"""
import sys
from pathlib import Path

# 프로젝트 루트를 path에 추가
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import streamlit as st
from streamlit_autorefresh import st_autorefresh
from database.supabase_client import get_supabase

# 페이지 설정
st.set_page_config(
    page_title="CelebPulse",
    page_icon="📡",
    layout="wide",
    initial_sidebar_state="expanded",
)

# CSS 스타일
st.markdown("""
<style>
    .metric-card {
        background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
        padding: 1.2rem;
        border-radius: 12px;
        color: white;
        text-align: center;
    }
    .metric-card h3 { margin: 0; font-size: 0.85rem; opacity: 0.9; }
    .metric-card h1 { margin: 0.3rem 0 0; font-size: 2rem; }
    .severity-critical { color: #ef4444; font-weight: bold; }
    .severity-high { color: #f97316; font-weight: bold; }
    .severity-medium { color: #eab308; }
    .severity-low { color: #3b82f6; }
    .platform-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 0.75rem;
        font-weight: 600;
    }
</style>
""", unsafe_allow_html=True)


def get_db():
    """Supabase 클라이언트 (캐시)"""
    return get_supabase()


# === 사이드바 ===
with st.sidebar:
    st.markdown("## CelebPulse")
    st.caption("연예, 이슈를 감지하다")
    st.divider()

    page = st.radio(
        "메뉴",
        ["홈", "실시간 검색순위", "키워드 분석", "커뮤니티 모니터링", "환경설정"],
        label_visibility="collapsed",
    )

    st.divider()

    # 자동 새로고침 설정
    auto_refresh = st.toggle("자동 새로고침", value=True)
    if auto_refresh:
        interval = st.select_slider(
            "새로고침 간격",
            options=[30, 60, 120, 300],
            value=60,
            format_func=lambda x: f"{x}초" if x < 60 else f"{x//60}분",
        )
        st_autorefresh(interval=interval * 1000, key="auto_refresh")

    st.divider()
    st.caption("v1.0 | 실시간 이슈 검색기")


# === 페이지 라우팅 ===
if page == "홈":
    from ui.pages.home import render_home
    render_home()
elif page == "실시간 검색순위":
    from ui.pages.rankings import render_rankings
    render_rankings()
elif page == "키워드 분석":
    from ui.pages.keywords import render_keywords
    render_keywords()
elif page == "커뮤니티 모니터링":
    from ui.pages.community import render_community
    render_community()
elif page == "환경설정":
    from ui.pages.settings_page import render_settings
    render_settings()
