import streamlit as st
import plotly.express as px
import pandas as pd
from datetime import datetime, timedelta
from database.supabase_client import get_supabase


PLATFORM_LABELS = {
    "theqoo": "더쿠",
    "dcinside": "디시인사이드",
    "fmkorea": "에펨코리아",
    "nate": "네이트",
}
PLATFORM_COLORS = {
    "theqoo": "#a855f7",
    "dcinside": "#3b82f6",
    "fmkorea": "#22c55e",
    "nate": "#ef4444",
}


def render_home():
    supabase = get_supabase()
    since = (datetime.now() - timedelta(hours=24)).isoformat()

    # === 상단 메트릭 ===
    col1, col2, col3, col4 = st.columns(4)
    try:
        rk = supabase.table("realtime_rankings").select("id", count="exact").gte("created_at", since).execute()
        cm = supabase.table("community_posts").select("id", count="exact").gte("collected_at", since).execute()
        tr = supabase.table("trending_issues").select("id", count="exact").gte("created_at", since).execute()
        ar = supabase.table("articles").select("id", count="exact").gte("collected_at", since).execute()
    except Exception:
        rk = cm = tr = ar = type("R", (), {"count": 0})()

    col1.metric("추적 키워드", f"{rk.count or 0}")
    col2.metric("급상승 이슈", f"{tr.count or 0}")
    col3.metric("커뮤니티 글", f"{cm.count or 0}")
    col4.metric("수집 기사", f"{ar.count or 0}")

    st.divider()

    # === 카테고리 탭 ===
    tab_ent, tab_social = st.tabs(["연예", "사회이슈"])

    with tab_ent:
        _render_main_view(supabase, category="entertainment")
    with tab_social:
        _render_main_view(supabase, category="social_issue")


def _render_main_view(supabase, category: str = "entertainment"):
    col_left, col_right = st.columns([3, 2])

    # === 실시간 검색순위 ===
    with col_left:
        st.subheader("실시간 검색순위")
        try:
            resp = (
                supabase.table("realtime_rankings")
                .select("keyword, final_rank, score, appearances, detail")
                .eq("category", category)
                .order("created_at", desc=True)
                .limit(100)
                .execute()
            )
            if resp.data:
                seen = set()
                unique = []
                for item in resp.data:
                    kw = item["keyword"]
                    if kw not in seen:
                        seen.add(kw)
                        unique.append(item)
                    if len(unique) >= 15:
                        break

                portal_labels = {
                    "nate": "네이트", "naver_datalab": "네이버", "daum": "다음",
                    "signal_bz": "시그널", "google_trends": "구글", "zum": "줌",
                }

                for i, item in enumerate(unique):
                    kw = item["keyword"]
                    apps = item.get("appearances", 0)
                    score = item.get("score", 0)
                    detail = item.get("detail", {})
                    portals = [portal_labels.get(p, p) for p in detail.keys()] if isinstance(detail, dict) else []
                    portal_badges = " ".join([f"`{p}`" for p in portals[:4]])

                    if apps >= 3:
                        st.markdown(f"**{i+1}. :red[{kw}]** — 점수 {score} | {apps}개 포털 {portal_badges}")
                    elif apps >= 2:
                        st.markdown(f"**{i+1}. :orange[{kw}]** — 점수 {score} | {apps}개 포털 {portal_badges}")
                    else:
                        st.markdown(f"{i+1}. {kw} — 점수 {score} {portal_badges}")
            else:
                st.info("데이터 없음. main.py를 실행해주세요.")
        except Exception as e:
            st.warning(f"로드 실패: {e}")

    # === 급상승 ===
    with col_right:
        st.subheader("급상승 감지")
        try:
            surge = (
                supabase.table("trending_issues")
                .select("keyword, severity, detail, created_at")
                .eq("category", category)
                .order("created_at", desc=True)
                .limit(10)
                .execute()
            )
            if surge.data:
                for issue in surge.data:
                    sev = issue.get("severity", "low")
                    icon = {"critical": "🔴", "high": "🟠", "medium": "🟡"}.get(sev, "🔵")
                    d = issue.get("detail", {})
                    st.markdown(f"{icon} **{issue['keyword']}** — {d.get('appearances',0)}개 포털, 순위 {d.get('rank','-')}")
            else:
                st.info("감지된 이슈 없음")
        except Exception:
            pass

    st.divider()

    # === 커뮤니티 모니터링 ===
    st.subheader("실시간 커뮤니티 모니터링")
    tab_new, tab_top = st.tabs(["🆕 최신글", "🔥 인기글"])

    with tab_new:
        _render_posts(supabase, "collected_at", category)
    with tab_top:
        _render_posts(supabase, "views", category)


def _render_posts(supabase, sort_by: str, category: str = "entertainment"):
    try:
        resp = (
            supabase.table("community_posts")
            .select("title, platform, views, comments, url, collected_at")
            .eq("category", category)
            .order(sort_by, desc=True)
            .limit(20)
            .execute()
        )

        if not resp.data:
            st.info("수집된 글이 없습니다.")
            return

        # 중복 제거: 같은 제목의 글은 첫 번째만 표시
        seen_titles = set()
        posts = []
        for post in resp.data:
            title = post.get("title", "").strip()
            if title and title not in seen_titles:
                seen_titles.add(title)
                posts.append(post)

        for post in posts:
            platform = post.get("platform", "")
            label = PLATFORM_LABELS.get(platform, platform)
            color = PLATFORM_COLORS.get(platform, "#888")
            title = post.get("title", "")
            views = post.get("views", 0)
            comments = post.get("comments", 0)
            url = post.get("url", "")

            col_badge, col_title, col_btn = st.columns([0.8, 4.2, 0.8])

            with col_badge:
                st.markdown(
                    f'<span style="background:{color};color:white;padding:3px 10px;'
                    f'border-radius:12px;font-size:0.75rem;font-weight:600;'
                    f'white-space:nowrap;">{label}</span>',
                    unsafe_allow_html=True,
                )

            with col_title:
                if url:
                    st.markdown(f"**[{title}]({url})**")
                else:
                    st.markdown(f"**{title}**")
                st.caption(f"👁 {views:,}  |  💬 {comments:,}")

            with col_btn:
                if url:
                    st.link_button("원문", url, use_container_width=True)

    except Exception as e:
        st.warning(f"로드 실패: {e}")
