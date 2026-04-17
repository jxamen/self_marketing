-- 세부 주문서(allocation)에 일수량 + 실행기간 컬럼 추가
-- 의미:
--   daily_quantity   = 매체가 '하루'에 받을 참여 수 (user-facing 할당 기준)
--   allocated_quantity = daily_quantity × (end_date - start_date + 1), 총 캡
--   start_date / end_date = 주문의 실행기간 스냅샷

ALTER TABLE order_media_allocations ADD COLUMN daily_quantity INTEGER NOT NULL DEFAULT 0;
ALTER TABLE order_media_allocations ADD COLUMN start_date TEXT;
ALTER TABLE order_media_allocations ADD COLUMN end_date TEXT;
