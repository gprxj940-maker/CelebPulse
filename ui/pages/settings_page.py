import streamlit as st
from config.settings import settings


def render_settings():
    st.header("환경설정")

    st.subheader("연결 상태")

    col1, col2, col3 = st.columns(3)

    with col1:
        if settings.has_supabase():
            st.success("데이터베이스: 연결됨")
        else:
            st.error("데이터베이스: 미설정")
            st.caption(".env 파일에 DB 정보를 입력하세요")

    with col2:
        if settings.has_naver_api():
            st.success("네이버 검색 API: 활성")
        else:
            st.warning("네이버 검색 API: 비활성")
            st.caption("없어도 작동합니다 (네이버 트렌드만 제외)")

    with col3:
        if settings.has_telegram():
            st.success("텔레그램 알림: 활성")
        else:
            st.warning("텔레그램 알림: 비활성")
            st.caption(".env 파일에 봇 토큰을 입력하세요")

    st.divider()

    st.subheader("수집 간격")
    st.markdown(f"""
    | 항목 | 간격 |
    |------|------|
    | 검색순위 | {settings.rank_interval // 60}분 |
    | 커뮤니티 | {settings.community_interval // 60}분 |
    | 뉴스 | {settings.news_interval // 60}분 |
    | 급상승 감지 | {settings.detection_interval // 3600}시간 |
    """)

    st.caption("간격 변경은 .env 파일에서 수정 후 재시작하세요.")

    st.divider()

    st.subheader("수동 수집")
    st.caption("아래 버튼은 로컬에서 수집기(main.py)가 실행 중일 때만 작동합니다.")

    if st.button("즉시 전체 수집", type="primary"):
        st.info("수집기를 실행 중인 터미널에서 자동 수집됩니다.")

    st.divider()

    st.subheader("데이터 현황")
    try:
        from database.supabase_client import get_supabase
        supabase = get_supabase()

        tables = [
            ("realtime_rankings", "검색순위"),
            ("articles", "기사"),
            ("community_posts", "커뮤니티 게시글"),
            ("trending_issues", "급상승 이슈"),
            ("keyword_mentions", "키워드 언급률"),
            ("credibility_scores", "신뢰도 분석"),
            ("known_celebrities", "등록된 연예인"),
        ]

        cols = st.columns(4)
        for i, (table_name, label) in enumerate(tables):
            try:
                resp = supabase.table(table_name).select("id", count="exact").limit(0).execute()
                count = resp.count or 0
                cols[i % 4].metric(label, f"{count:,}건")
            except Exception:
                cols[i % 4].metric(label, "조회 실패")

    except Exception as e:
        st.error(f"데이터베이스 연결 실패: {e}")
