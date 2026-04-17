-- 상품 수량 모드 추가
--   daily: 일일 수량 × 기간 (기존 동작, REWARD/BLOG_REVIEW/SNS 등)
--   total: 총 모집 수 (기간 무관, EXPERIENCE 등)
ALTER TABLE products ADD COLUMN quantity_mode TEXT NOT NULL DEFAULT 'daily' CHECK(quantity_mode IN ('daily', 'total'));

-- 일 최소 주문 수량 (daily 모드 전용, REWARD 등에 적용. 0 = 제한 없음)
-- 예: REWARD는 "일 100회 미만 주문 불가"
ALTER TABLE products ADD COLUMN min_daily_quantity INTEGER NOT NULL DEFAULT 0;

-- 체험단(EXPERIENCE) 상품은 자동으로 total 모드로 전환
UPDATE products SET quantity_mode = 'total' WHERE product_type = 'EXPERIENCE';

-- REWARD 상품은 기본 일 최소 100회로 설정 (필요 시 어드민에서 조정)
UPDATE products SET min_daily_quantity = 100 WHERE product_type = 'REWARD';
