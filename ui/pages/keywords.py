import streamlit as st
import plotly.express as px
import plotly.graph_objects as go
import pandas as pd
from database.supabase_client import get_supabase
from analyzers.sentiment import SentimentAnalyzer
from analyzers.mention_tracker import MentionTracker
from analyzers.fact_checker import FactChecker


def render_keywords():
    st.header("키워드 분석")

    supabase = get_supabase()
    sentiment_analyzer = SentimentAnalyzer()

    # 키워드 입력
    keyword = st.text_input("분석할 키워드 입력", placeholder="예: 아이유, 뉴진스")

    if not keyword:
        st.info("키워드를 입력하면 언급률, 확인율, 감성 분석 결과를 보여줍니다.")
        return

    col1, col2 = st.columns(2)

    # === 언급률 ===
    with col1:
        st.subheader("언급률")
        tracker = MentionTracker()
        mention = tracker.calculate_mention_rate(keyword, "24h")

        if mention:
            st.metric("언급률", f"{mention['mention_rate']}%")
            st.metric("언급 수", f"{mention['mention_count']} / {mention['total_articles']}")

            if mention.get("sources"):
                source_df = pd.DataFrame([
                    {"출처": k, "건수": v}
                    for k, v in mention["sources"].items()
                ])
                fig = px.bar(source_df, x="출처", y="건수", color="출처")
                fig.update_layout(height=250, showlegend=False, margin=dict(l=0, r=0, t=10, b=0))
                st.plotly_chart(fig, use_container_width=True)
        else:
            st.info("데이터가 부족합니다.")

    # === 확인율 ===
    with col2:
        st.subheader("확인율 / 신뢰도")
        checker = FactChecker()
        cred = checker.calculate_credibility(keyword)

        if cred:
            score = cred["overall_score"]
            level = cred["level"]

            # 게이지 차트
            fig = go.Figure(go.Indicator(
                mode="gauge+number",
                value=score,
                title={"text": f"확인율 ({level})"},
                gauge={
                    "axis": {"range": [0, 100]},
                    "bar": {"color": "#6366f1"},
                    "steps": [
                        {"range": [0, 40], "color": "#fecaca"},
                        {"range": [40, 70], "color": "#fef08a"},
                        {"range": [70, 100], "color": "#bbf7d0"},
                    ],
                },
            ))
            fig.update_layout(height=250, margin=dict(l=20, r=20, t=40, b=0))
            st.plotly_chart(fig, use_container_width=True)

            st.info(f"**판단:** {cred['recommendation']}")
        else:
            st.info("데이터가 부족합니다.")

    st.divider()

    # === 감성 분석 ===
    st.subheader("관련 커뮤니티 반응")
    try:
        resp = (
            supabase.table("community_posts")
            .select("title, platform, views, comments, posted_at")
            .ilike("title", f"%{keyword}%")
            .order("posted_at", desc=True)
            .limit(20)
            .execute()
        )

        if resp.data:
            # 감성 분석
            titles = [r["title"] for r in resp.data]
            batch_result = sentiment_analyzer.analyze_batch(titles)

            sentiment_display = {
                "positive": ("🟢", "긍정"),
                "negative": ("🔴", "부정"),
                "neutral": ("⚪", "중립"),
            }
            icon, label = sentiment_display.get(batch_result["label"], ("⚪", "중립"))
            st.metric(
                "전체 감성",
                f"{icon} {label} ({batch_result['avg_score']})",
            )

            # 게시글 목록
            df = pd.DataFrame(resp.data)
            df.columns = ["제목", "플랫폼", "조회수", "댓글", "작성일"]
            st.dataframe(df, use_container_width=True, hide_index=True)
        else:
            st.info(f"'{keyword}' 관련 커뮤니티 글이 없습니다.")
    except Exception as e:
        st.warning(f"커뮤니티 데이터 로드 실패: {e}")
