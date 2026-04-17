-- ─── product_media_mappings 에 매체별 상품 단가 추가 ───
-- 같은 상품이라도 매체마다 단가가 다를 수 있음 (예: 플레이스 저장 상품 — A 매체 500원, B 매체 700원)
ALTER TABLE product_media_mappings ADD COLUMN unit_price REAL NOT NULL DEFAULT 0;
