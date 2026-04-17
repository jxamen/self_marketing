-- 미션 엔트리 방식 기본 카탈로그 5종 (is_system=1)
-- 템플릿 변수: {keyword} {product_name} {oquery} {encoded_target}
--   {encoded_target} = target_url_template 값을 URL 인코딩 한 문자열 (scheme_template 안에서 사용)

INSERT INTO mission_entry_methods (code, label, description, scheme_template, fallback_url_template, target_url_template, is_system, is_active, sort_order) VALUES

('naver_app_random', '네이버앱 · 랜덤 검색',
 '네이버 앱 스킴으로 열고, 앱이 없으면 네이버 모바일 웹 검색으로 fallback.',
 'naversearchapp://inappbrowser?url={encoded_target}&target=new&version=6',
 'https://m.search.naver.com/search.naver?query={keyword}',
 'https://m.search.naver.com/search.naver?query={keyword}&where=m&sm=mob_sly.hst&acr=10',
 1, 1, 10),

('naver_web_random', '네이버웹 · 랜덤 검색',
 '브라우저에서 네이버 모바일 검색 직접 열기. 앱 스킴 없음.',
 NULL,
 'https://m.search.naver.com/search.naver?query={keyword}',
 NULL,
 1, 1, 20),

('google_app_naver', '구글앱 → 네이버 검색',
 '구글 앱에서 "네이버" 검색. 앱 없으면 구글 웹으로 fallback.',
 'googleapp://www.google.com/search?q=%EB%84%A4%EC%9D%B4%EB%B2%84',
 'https://www.google.com/search?q=%EB%84%A4%EC%9D%B4%EB%B2%84',
 NULL,
 1, 1, 30),

('google_web_naver', '구글웹 → 네이버 검색',
 '구글 웹에서 "네이버" 검색 결과 페이지 열기.',
 NULL,
 'https://www.google.com/search?q=%EB%84%A4%EC%9D%B4%EB%B2%84',
 NULL,
 1, 1, 40),

('daum_web_naver', '다음웹 → 네이버 검색',
 '다음 웹에서 "네이버" 검색 결과 페이지 열기.',
 NULL,
 'https://search.daum.net/search?q=%EB%84%A4%EC%9D%B4%EB%B2%84',
 NULL,
 1, 1, 50);
