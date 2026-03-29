import streamlit as st
import plotly.express as px
import pandas as pd
from datetime import datetime, timedelta
from database.supabase_client import get_supabase


def render_rankings():
    st.header("실시간 검색순위")

    supabase = get_supabase()

    # 필터
    col1, col2 = st.columns([1, 1])
    with col1:
        hours = st.selectbox("기간", [1, 6, 12, 24], index=0, format_func=lambda x: f"최근 {x}시간")
    with col2:
        min_appearances = st.slider("최소 포털 수", 1, 6, 1)

    since = (datetime.now() - timedelta(hours=hours)).isoformat()

    try:
        resp = (
            supabase.table("realtime_rankings")
            .select("*")
            .gte("created_at", since)
            .gte("appearances", min_appearances)
            .order("score", desc=True)
            .limit(100)
            .execute()
        )

        if not resp.data:
            st.info("해당 기간에 수집된 데이터가 없습니다.")
            return

        df = pd.DataFrame(resp.data)

        # 중복 키워드 제거 (최신 것만)
        df = df.drop_duplicates(subset=["keyword"], keep="first")

        st.subheader(f"TOP {len(df)} 키워드")

        # 테이블
        display_df = df[["keyword", "final_rank", "score", "appearances"]].copy()
        display_df.columns = ["키워드", "순위", "점수", "포털 수"]
        display_df = display_df.reset_index(drop=True)
        display_df.index += 1

        st.dataframe(display_df, use_container_width=True, height=500)

        st.divider()

        # 포털별 분포 차트
        st.subheader("포털별 키워드 분포")

        # detail 컬럼에서 포털 정보 추출
        portal_labels = {
            "nate": "네이트", "naver_datalab": "네이버", "daum": "다음",
            "signal_bz": "시그널", "google_trends": "구글", "zum": "줌",
        }
        portal_counts = {v: 0 for v in portal_labels.values()}
        for _, row in df.iterrows():
            detail = row.get("detail", {})
            if isinstance(detail, dict):
                for portal in detail:
                    label = portal_labels.get(portal)
                    if label:
                        portal_counts[label] += 1

        portal_df = pd.DataFrame([
            {"포털": k, "키워드 수": v}
            for k, v in portal_counts.items()
        ])

        fig = px.pie(portal_df, names="포털", values="키워드 수", hole=0.4)
        fig.update_layout(height=350, margin=dict(l=0, r=0, t=10, b=0))
        st.plotly_chart(fig, use_container_width=True)

    except Exception as e:
        st.error(f"데이터 로드 실패: {e}")
