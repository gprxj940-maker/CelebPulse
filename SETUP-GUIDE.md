# CelebPulse 설치 가이드

## 1단계: Python 설치 확인

터미널에서 확인:
```
python --version
```
Python 3.10 이상이면 OK. 없으면 https://python.org 에서 설치.

---

## 2단계: 패키지 설치

```
cd celeb-pulse-final
pip install -r requirements.txt
```

---

## 3단계: Supabase 설정 (필수)

### 3-1. 계정 생성
1. https://supabase.com 접속
2. "Start your project" 클릭
3. GitHub 계정으로 로그인

### 3-2. 프로젝트 생성
1. "New Project" 클릭
2. 프로젝트 이름: `celeb-pulse` (자유)
3. Database Password: 아무거나 (메모해두기)
4. Region: Northeast Asia (Seoul) 선택
5. "Create new project" 클릭

### 3-3. API 키 확인
1. 프로젝트 대시보드 > Settings > API
2. **Project URL** 복사 → `SUPABASE_URL`
3. **anon public key** 복사 → `SUPABASE_KEY`

### 3-4. 테이블 생성
1. 프로젝트 대시보드 > SQL Editor
2. `database/db_init.py` 안의 SQL을 복사해서 붙여넣기
3. "Run" 클릭
4. 7개 테이블 생성 확인 (Table Editor에서 확인)

### 3-5. RLS 비활성화
1. Authentication > Policies
2. 각 테이블에서 RLS를 "Disabled"로 변경
   (또는 SQL Editor에서 아래 실행)
```sql
ALTER TABLE realtime_rankings DISABLE ROW LEVEL SECURITY;
ALTER TABLE articles DISABLE ROW LEVEL SECURITY;
ALTER TABLE article_comments DISABLE ROW LEVEL SECURITY;
ALTER TABLE community_posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE keyword_mentions DISABLE ROW LEVEL SECURITY;
ALTER TABLE credibility_scores DISABLE ROW LEVEL SECURITY;
ALTER TABLE trending_issues DISABLE ROW LEVEL SECURITY;
```

---

## 4단계: 네이버 데이터랩 API (선택)

> 없어도 작동합니다. 네이버 검색 트렌드 데이터만 빠집니다.

1. https://developers.naver.com 접속
2. 로그인 > "Application" > "Application 등록"
3. 애플리케이션 이름: `CelebPulse`
4. 사용 API: "데이터랩 (검색어트렌드)" 선택
5. 등록 완료 후 Client ID / Client Secret 복사

---

## 5단계: Telegram 봇 설정

### 5-1. 봇 생성
1. Telegram에서 `@BotFather` 검색
2. `/newbot` 명령 입력
3. 봇 이름 입력: `CelebPulse Bot` (자유)
4. 봇 username 입력: `celebpulse_bot` (자유, 고유해야 함)
5. 토큰이 나옴 → `TELEGRAM_BOT_TOKEN`

### 5-2. Chat ID 확인
1. 생성한 봇에게 아무 메시지 보내기
2. 브라우저에서 아래 URL 접속 (토큰 부분 교체):
   ```
   https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates
   ```
3. `"chat":{"id":123456789}` 에서 숫자 복사 → `TELEGRAM_CHAT_ID`

---

## 6단계: .env 파일 생성

`.env.example`을 복사해서 `.env`로 만들고, 위에서 얻은 값들을 입력:

```
cp .env.example .env
```

.env 파일 편집:
```
SUPABASE_URL=https://abcdefg.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIs...
NAVER_CLIENT_ID=abc123
NAVER_CLIENT_SECRET=xyz789
TELEGRAM_BOT_TOKEN=7123456789:AAF...
TELEGRAM_CHAT_ID=123456789
```

---

## 7단계: 실행

```
python main.py
```

대시보드 (로컬):
```
streamlit run ui/dashboard.py
```
