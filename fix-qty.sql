-- 총수량 = 일수량 × 기간일수 로 보정
-- 주문 1: daily_qty=50, 04.10~04.15 = 6일 → 300
UPDATE orders SET quantity = 300, total_price = 300 * unit_price WHERE id = 1;
-- 주문 2: daily_qty=30, 04.08~04.18 = 11일 → 330
UPDATE orders SET quantity = 330, total_price = 330 * unit_price WHERE id = 2;
-- 주문 3: daily_qty=20, 04.12~04.20 = 9일 → 180
UPDATE orders SET quantity = 180, total_price = 180 * unit_price WHERE id = 3;
-- 주문 4: daily_qty=40, 04.05~04.12 = 8일 → 320
UPDATE orders SET quantity = 320, total_price = 320 * unit_price WHERE id = 4;
-- 주문 5: daily_qty=25, 04.11~04.16 = 6일 → 150
UPDATE orders SET quantity = 150, total_price = 150 * unit_price WHERE id = 5;
-- 주문 6: daily_qty=15, 04.09~04.14 = 6일 → 90
UPDATE orders SET quantity = 90, total_price = 90 * unit_price WHERE id = 6;
-- 주문 7: daily_qty=60, 04.13~04.19 = 7일 → 420
UPDATE orders SET quantity = 420, total_price = 420 * unit_price WHERE id = 7;
-- 주문 8: daily_qty=30, 04.14~04.21 = 8일 → 240
UPDATE orders SET quantity = 240, total_price = 240 * unit_price WHERE id = 8;
-- 주문 9: daily_qty=10, 04.10~04.17 = 8일 → 80
UPDATE orders SET quantity = 80, total_price = 80 * unit_price WHERE id = 9;
-- 주문 10: daily_qty=50, 04.07~04.13 = 7일 → 350
UPDATE orders SET quantity = 350, total_price = 350 * unit_price WHERE id = 10;
-- 주문 11: daily_qty=15, 04.12~04.18 = 7일 → 105
UPDATE orders SET quantity = 105, total_price = 105 * unit_price WHERE id = 11;
