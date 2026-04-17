-- 미션 옵션은 상품 메타가 아니라 주문 시 광고주가 선택하는 동적 필드 데이터로 변경
-- 0021 에서 추가한 컬럼 제거
ALTER TABLE products DROP COLUMN mission_options_json;
