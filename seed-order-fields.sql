-- 기존 잘못된 target_url 삭제
DELETE FROM order_field_values WHERE field_key = 'target_url';

-- 주문 1 (상품1: 네이버 플레이스 퀴즈)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (1, 'place_url', 'https://map.naver.com/v5/entry/place/1234567890');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (1, 'daily_qty', '50');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (1, 'start_date', '2026-04-10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (1, 'end_date', '2026-04-15');

-- 주문 2 (상품2: 네이버 플레이스 저장)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (2, 'keyword', '강남 맛집');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (2, 'place_url', 'https://map.naver.com/v5/entry/place/2345678901');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (2, 'daily_qty', '30');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (2, 'start_date', '2026-04-08');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (2, 'end_date', '2026-04-18');

-- 주문 3 (상품1: 네이버 플레이스 퀴즈)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (3, 'place_url', 'https://map.naver.com/v5/entry/place/3456789012');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (3, 'daily_qty', '20');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (3, 'start_date', '2026-04-12');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (3, 'end_date', '2026-04-20');

-- 주문 4 (상품3: 쇼핑 방문)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (4, 'keyword', '무선 이어폰');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (4, 'shop_url', 'https://smartstore.naver.com/shop1/products/100001');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (4, 'daily_qty', '40');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (4, 'start_date', '2026-04-05');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (4, 'end_date', '2026-04-12');

-- 주문 5 (상품1: 네이버 플레이스 퀴즈)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (5, 'keyword', '홍대 카페');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (5, 'place_url', 'https://map.naver.com/v5/entry/place/4567890123');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (5, 'daily_qty', '25');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (5, 'start_date', '2026-04-11');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (5, 'end_date', '2026-04-16');

-- 주문 6 (상품2: 네이버 플레이스 저장)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (6, 'keyword', '이태원 레스토랑');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (6, 'place_url', 'https://map.naver.com/v5/entry/place/5678901234');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (6, 'daily_qty', '15');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (6, 'start_date', '2026-04-09');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (6, 'end_date', '2026-04-14');

-- 주문 7 (상품1: 네이버 플레이스 퀴즈)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (7, 'keyword', '서초 피부과');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (7, 'place_url', 'https://map.naver.com/v5/entry/place/6789012345');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (7, 'daily_qty', '60');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (7, 'start_date', '2026-04-13');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (7, 'end_date', '2026-04-19');

-- 주문 8 (상품1: 네이버 플레이스 퀴즈)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (8, 'keyword', '판교 헬스장');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (8, 'place_url', 'https://map.naver.com/v5/entry/place/7890123456');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (8, 'daily_qty', '30');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (8, 'start_date', '2026-04-14');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (8, 'end_date', '2026-04-21');

-- 주문 9 (상품3: 쇼핑 방문)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (9, 'keyword', '캠핑 의자');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (9, 'shop_url', 'https://smartstore.naver.com/shop2/products/200002');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (9, 'daily_qty', '10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (9, 'start_date', '2026-04-10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (9, 'end_date', '2026-04-17');

-- 주문 10 (상품2: 네이버 플레이스 저장)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (10, 'keyword', '잠실 네일샵');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (10, 'place_url', 'https://map.naver.com/v5/entry/place/8901234567');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (10, 'daily_qty', '50');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (10, 'start_date', '2026-04-07');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (10, 'end_date', '2026-04-13');

-- 주문 11 (상품1: 네이버 플레이스 퀴즈) — keyword, place_url 이미 있음
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (11, 'daily_qty', '15');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (11, 'start_date', '2026-04-12');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (11, 'end_date', '2026-04-18');
