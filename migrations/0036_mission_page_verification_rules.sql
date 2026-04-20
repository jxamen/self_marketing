-- 검증 규칙 재설계: 고정 enum 타입(exact_text/image_match/url_pattern) 에서
-- 카탈로그 기반 규칙 code 로 변경. 신규 규칙은 verification-rules/ 모듈로 확장.
--
-- 구 verification_type 컬럼은 CHECK 제약 때문에 신규 값 저장 불가 → 신규 컬럼 추가.
-- 기존 데이터는 상당 부분 기획 불일치로 재설정 예정이므로 구 컬럼은 두고 미사용 처리.

ALTER TABLE mission_pages ADD COLUMN verification_rule_code TEXT;
