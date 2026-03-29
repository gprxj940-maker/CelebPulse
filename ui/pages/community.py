import streamlit as st
import pandas as pd
from datetime import datetime, timedelta
from database.supabase_client import get_supabase


PLATFORM_MAP = {
    "전체": "전체",
    "더쿠": "theqoo",
    "디시인사이드": "dcinside",
    "에펨코리아": "fmkorea",
}
PLATFORM_LABELS = {
    "theqoo": "더쿠",
    "dcinside": "디시인사이드",
    "fmkorea": "에펨코리아",
}


def render_community():
    st.header("커뮤니티 모니터링")

    supabase = get_supabase()

    # 필터
    col1, col2, col3 = st.columns(3)
    with col1:
        platform_label = st.selectbox("플랫폼", ["전체", "더쿠", "디시인사이드", "에펨코리아"])
        platform = PLATFORM_MAP.get(platform_label, "전체")
    with col2:
        sort_by = st.selectbox("정렬", ["최신순", "조회수순", "댓글순"])
    with col3:
        keyword_filter = st.text_input("키워드 필터", placeholder="검색어 입력")

    # 탭
    tab_new, tab_top = st.tabs(["최신글", "조회수 인기글"])

    sort_field = {
        "최신순": "posted_at",
        "조회수순": "views",
        "댓글순": "comments",
    }.get(sort_by, "posted_at")

    with tab_new:
        _render_posts(supabase, platform, sort_field, keyword_filter, mode="new")

    with tab_top:
        _render_posts(supabase, platform, "views", keyword_filter, mode="top")


def _render_posts(supabase, platform: str, sort_field: str, keyword: str, mode: str):
    """게시글 목록 렌더링"""
    try:
        query = supabase.table("community_posts").select("*")

        if platform != "전체":
            query = query.eq("platform", platform)

        if keyword:
            query = query.ilike("title", f"%{keyword}%")

        if mode == "new":
            since = (datetime.now() - timedelta(hours=6)).isoformat()
            query = query.gte("collected_at", since)

        resp = query.order(sort_field, desc=True).limit(50).execute()

        if not resp.data:
            st.info("게시글이 없습니다.")
            return

        # URL 기반 중복 제거 (최신 수집분만 유지)
        seen_urls = set()
        unique_posts = []
        for post in resp.data:
            url = post.get("url", "")
            if url and url in seen_urls:
                continue
            if url:
                seen_urls.add(url)
            unique_posts.append(post)
        resp_data = unique_posts

        # 플랫폼 색상
        platform_colors = {
            "theqoo": "🟣",
            "dcinside": "🔵",
            "fmkorea": "🟢",
        }

        for post in resp_data:
            plat = post.get("platform", "")
            plat_label = PLATFORM_LABELS.get(plat, plat)
            icon = platform_colors.get(plat, "⚪")
            title = post.get("title", "")
            views = post.get("views", 0)
            comments = post.get("comments", 0)

            with st.container():
                col1, col2 = st.columns([5, 1])
                with col1:
                    st.markdown(f"{icon} **{title}**")
                    st.caption(f"{plat_label} | 조회 {views:,} | 댓글 {comments:,}")
                with col2:
                    url = post.get("url", "")
                    if url:
                        st.link_button("원문", url, use_container_width=True)
                st.divider()

    except Exception as e:
        st.warning(f"데이터 로드 실패: {e}")
