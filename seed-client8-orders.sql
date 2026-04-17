-- client_id=8 (A브랜드 담당자, distributor_id=1) 기존 주문에 동적 필드 보강 + 추가 주문

-- 기존 주문 19: keyword 있음, 기간 추가
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (19, 'start_date', '2026-04-05');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (19, 'end_date', '2026-04-12');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (19, 'place_url', 'https://map.naver.com/v5/entry/place/1001001001');

-- 기존 주문 20: keyword 없음, 추가
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (20, 'keyword', '강남 맛집');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (20, 'start_date', '2026-04-01');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (20, 'end_date', '2026-04-10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (20, 'place_url', 'https://map.naver.com/v5/entry/place/2002002002');

-- 기존 주문 22: keyword 있음, 기간 추가
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (22, 'start_date', '2026-04-11');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (22, 'end_date', '2026-04-20');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (22, 'shop_url', 'https://smartstore.naver.com/beauty1/products/700001');

-- 기존 주문 24: keyword 있음, 기간 추가
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (24, 'start_date', '2026-04-08');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (24, 'end_date', '2026-04-15');

-- 추가 주문 6건 (다양한 상태)
INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '8', 4, 500, 300, 150000, 'running', 'standard', '8', '2026-04-13T10:00:00.000Z', '2026-04-13T10:00:00.000Z');

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '8', 6, 1500, 120, 180000, 'pending', 'standard', '8', '2026-04-13T08:30:00.000Z', '2026-04-13T08:30:00.000Z');

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '8', 1, 300, 200, 60000, 'reserved', 'standard', '8', '2026-04-12T15:00:00.000Z', '2026-04-12T15:00:00.000Z');

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, created_by, created_at, updated_at)
VALUES (1, '8', 2, 400, 250, 100000, 'completed', 'standard', '2026-04-09T23:59:00.000Z', '8', '2026-04-06T09:00:00.000Z', '2026-04-09T23:59:00.000Z');

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '8', 5, 8, 10000, 80000, 'running', 'reviewer', '8', '2026-04-10T14:00:00.000Z', '2026-04-10T14:00:00.000Z');

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, canceled_at, cancel_reason, created_by, created_at, updated_at)
VALUES (1, '8', 3, 200, 180, 36000, 'refunded', 'standard', '2026-04-08T12:00:00.000Z', '상품 변경으로 환불', '8', '2026-04-04T11:30:00.000Z', '2026-04-08T12:00:00.000Z');
