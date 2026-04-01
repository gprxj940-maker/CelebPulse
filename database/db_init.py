"""
Supabase DB 테이블 초기화

Supabase 대시보드 > SQL Editor에서 이 파일의 SQL을 실행하세요.
또는 python -m database.db_init 으로 안내 메시지를 출력합니다.
"""

SCHEMA_SQL = """
-- ============================================
-- CelebPulse DB Schema (Supabase / PostgreSQL)
-- ============================================

-- 실시간 검색순위
CREATE TABLE IF NOT EXISTS realtime_rankings (
    id BIGSERIAL PRIMARY KEY,
    keyword TEXT NOT NULL,
    final_rank INTEGER,
    score REAL,
    appearances INTEGER,
    detail JSONB,
    category TEXT DEFAULT 'entertainment',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rankings_created ON realtime_rankings(created_at);
CREATE INDEX IF NOT EXISTS idx_rankings_keyword ON realtime_rankings(keyword);

-- 기사
CREATE TABLE IF NOT EXISTS articles (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT,
    url TEXT UNIQUE,
    source TEXT,
    category TEXT,
    credibility_level TEXT,
    likes INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    collected_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source);
CREATE INDEX IF NOT EXISTS idx_articles_created ON articles(created_at);

-- 기사 댓글
CREATE TABLE IF NOT EXISTS article_comments (
    id BIGSERIAL PRIMARY KEY,
    article_id BIGINT REFERENCES articles(id) ON DELETE CASCADE,
    author TEXT,
    content TEXT,
    sentiment_score REAL,
    likes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 커뮤니티 게시글
CREATE TABLE IF NOT EXISTS community_posts (
    id BIGSERIAL PRIMARY KEY,
    post_id TEXT,
    platform TEXT,
    title TEXT NOT NULL,
    content TEXT,
    author TEXT,
    url TEXT,
    views INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    sentiment TEXT,
    category TEXT DEFAULT 'entertainment',
    posted_at TIMESTAMPTZ,
    collected_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_platform ON community_posts(platform);
CREATE INDEX IF NOT EXISTS idx_community_posted ON community_posts(posted_at);

-- 키워드 언급률
CREATE TABLE IF NOT EXISTS keyword_mentions (
    id BIGSERIAL PRIMARY KEY,
    keyword TEXT NOT NULL,
    mention_rate REAL,
    total_articles INTEGER,
    mention_count INTEGER,
    sources JSONB,
    trend TEXT,
    time_period TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mentions_keyword ON keyword_mentions(keyword);

-- 신뢰도/확인율
CREATE TABLE IF NOT EXISTS credibility_scores (
    id BIGSERIAL PRIMARY KEY,
    keyword TEXT NOT NULL,
    overall_score REAL,
    level TEXT,
    verified_pct REAL,
    confirmed_pct REAL,
    reported_pct REAL,
    rumor_pct REAL,
    recommendation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_credibility_keyword ON credibility_scores(keyword);

-- 급상승 이슈
CREATE TABLE IF NOT EXISTS trending_issues (
    id BIGSERIAL PRIMARY KEY,
    keyword TEXT NOT NULL,
    trigger_type TEXT,
    severity TEXT,
    detail JSONB,
    category TEXT DEFAULT 'entertainment',
    notified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trending_created ON trending_issues(created_at);

-- RLS (Row Level Security) 비활성화 - 서비스 키 사용 시
-- 필요하면 Supabase 대시보드에서 각 테이블의 RLS를 OFF로 설정
"""


def print_setup_guide():
    print("=" * 60)
    print("  CelebPulse DB 초기화 가이드")
    print("=" * 60)
    print()
    print("1. Supabase 대시보드 (https://supabase.com) 접속")
    print("2. 프로젝트 선택 > SQL Editor 클릭")
    print("3. 아래 SQL을 복사해서 실행:")
    print()
    print("-" * 60)
    print(SCHEMA_SQL)
    print("-" * 60)
    print()
    print("또는 schema.sql 파일을 직접 업로드하세요.")
    print()


if __name__ == "__main__":
    print_setup_guide()
