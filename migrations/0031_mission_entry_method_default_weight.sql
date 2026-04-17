-- 미션 엔트리 방식에 기본 가중치 추가
-- 상품별 start_method_ratios override 가 없으면 이 값이 사용됨.
-- 활성 방식들의 default_weight 합계가 100일 때 가중치 랜덤, 0이면 첫 활성 방식 fallback.

ALTER TABLE mission_entry_methods ADD COLUMN default_weight INTEGER NOT NULL DEFAULT 0;

-- 기본값 분배 (기본 5종): 50/25/10/10/5
UPDATE mission_entry_methods SET default_weight = 50 WHERE code = 'naver_app_random';
UPDATE mission_entry_methods SET default_weight = 25 WHERE code = 'naver_web_random';
UPDATE mission_entry_methods SET default_weight = 10 WHERE code = 'google_app_naver';
UPDATE mission_entry_methods SET default_weight = 10 WHERE code = 'google_web_naver';
UPDATE mission_entry_methods SET default_weight = 5 WHERE code = 'daum_web_naver';
