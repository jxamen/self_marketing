-- 세부 주문서 할당 수량을 "일수량 기준"으로 변경 + 기간 컬럼 추가
-- ────────────────────────────────────────────────────────────────────
-- 새 의미:
--   allocated_quantity = floor(daily_qty × fulfillment_ratio% × weight%) — 매체별 1일 할당
--   consumed_quantity  = 기간 동안 누적된 실제 참여 수
--   start_date / end_date = 주문의 실행 기간 스냅샷 (주문 기간 변경 시 갱신)

ALTER TABLE order_media_allocations ADD COLUMN start_date TEXT;
ALTER TABLE order_media_allocations ADD COLUMN end_date TEXT;
ALTER TABLE order_media_allocations ADD COLUMN daily_quantity INTEGER NOT NULL DEFAULT 0;
