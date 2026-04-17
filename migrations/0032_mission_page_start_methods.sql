-- 미션 페이지별 시작 방식(entry method) 가중치 + fallback URL 오버라이드
-- JSON 구조: [{"methodCode":"naver_app_integrated","weight":50,"fallbackUrl":"https://..."},...]
-- fallbackUrl 생략 시 mission_entry_methods.fallback_url_template 사용

ALTER TABLE mission_pages ADD COLUMN start_method_ratios TEXT;
