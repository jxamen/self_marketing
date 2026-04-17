-- 클라이언트 주문 시드 데이터
-- 스타광고주A (id=19, distributor_id=1), 스타광고주B (id=20, distributor_id=1), 블루광고주A (id=21, distributor_id=2)

-- 스타광고주A 주문 (7건)
INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '19', 1, 500, 200, 100000, 'running', 'standard', '19', '2026-04-13T09:30:00.000Z', '2026-04-13T09:30:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '19', 2, 200, 250, 50000, 'completed', 'standard', '19', '2026-04-10T14:20:00.000Z', '2026-04-12T18:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, created_by, created_at, updated_at)
VALUES (1, '19', 3, 1000, 180, 180000, 'completed', 'standard', '2026-04-08T23:59:00.000Z', '19', '2026-04-05T11:00:00.000Z', '2026-04-08T23:59:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '19', 4, 300, 300, 90000, 'pending', 'standard', '19', '2026-04-13T07:15:00.000Z', '2026-04-13T07:15:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, canceled_at, cancel_reason, created_by, created_at, updated_at)
VALUES (1, '19', 6, 2000, 120, 240000, 'canceled', 'standard', '2026-04-07T10:00:00.000Z', '키워드 변경으로 인한 취소', '19', '2026-04-06T16:45:00.000Z', '2026-04-07T10:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '19', 1, 100, 200, 20000, 'reserved', 'standard', '19', '2026-04-12T20:00:00.000Z', '2026-04-12T20:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '19', 5, 10, 10000, 100000, 'running', 'reviewer', '19', '2026-04-11T08:30:00.000Z', '2026-04-11T08:30:00.000Z');

-- 스타광고주B 주문 (4건)
INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '20', 1, 800, 180, 144000, 'running', 'standard', '20', '2026-04-12T10:00:00.000Z', '2026-04-12T10:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, created_by, created_at, updated_at)
VALUES (1, '20', 2, 500, 230, 115000, 'completed', 'standard', '2026-04-09T20:00:00.000Z', '20', '2026-04-03T09:00:00.000Z', '2026-04-09T20:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '20', 4, 150, 280, 42000, 'pending', 'standard', '20', '2026-04-13T06:30:00.000Z', '2026-04-13T06:30:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (1, '20', 3, 600, 170, 102000, 'refunded', 'standard', '20', '2026-04-01T15:00:00.000Z', '2026-04-04T12:00:00.000Z');

-- 블루광고주A 주문 (4건)
INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (2, '21', 1, 400, 220, 88000, 'running', 'standard', '21', '2026-04-11T13:00:00.000Z', '2026-04-11T13:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (2, '21', 6, 3000, 110, 330000, 'reserved', 'standard', '21', '2026-04-13T08:00:00.000Z', '2026-04-13T08:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, created_by, created_at, updated_at)
VALUES (2, '21', 2, 250, 240, 60000, 'completed', 'standard', '2026-04-10T22:00:00.000Z', '21', '2026-04-07T17:30:00.000Z', '2026-04-10T22:00:00.000Z');

INSERT OR IGNORE INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at, updated_at)
VALUES (2, '21', 5, 5, 12000, 60000, 'pending', 'reviewer', '21', '2026-04-13T10:45:00.000Z', '2026-04-13T10:45:00.000Z');

-- 주문 동적 필드 (키워드, 기간, URL 등)
-- 스타광고주A 주문들 (id는 기존 24건 이후 25~31)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (25, 'keyword', '강남 맛집');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (25, 'start_date', '2026-04-13');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (25, 'end_date', '2026-04-27');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (25, 'place_url', 'https://map.naver.com/v5/entry/place/1234567890');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (26, 'keyword', '홍대 카페');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (26, 'start_date', '2026-04-10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (26, 'end_date', '2026-04-12');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (26, 'place_url', 'https://map.naver.com/v5/entry/place/9876543210');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (27, 'keyword', '이태원 브런치');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (27, 'start_date', '2026-04-05');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (27, 'end_date', '2026-04-08');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (27, 'shop_url', 'https://smartstore.naver.com/brunch/products/300001');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (28, 'keyword', '서울 네일샵');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (28, 'shop_url', 'https://smartstore.naver.com/nail/products/400001');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (29, 'keyword', '판교 맛집');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (30, 'keyword', '성수동 카페');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (30, 'start_date', '2026-04-14');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (30, 'end_date', '2026-04-20');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (31, 'keyword', '압구정 피부과');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (31, 'start_date', '2026-04-11');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (31, 'end_date', '2026-04-25');

-- 스타광고주B 주문들 (32~35)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (32, 'keyword', '잠실 헬스장');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (32, 'start_date', '2026-04-12');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (32, 'end_date', '2026-04-30');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (32, 'place_url', 'https://map.naver.com/v5/entry/place/5551234567');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (33, 'keyword', '여의도 점심');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (33, 'start_date', '2026-04-03');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (33, 'end_date', '2026-04-09');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (33, 'place_url', 'https://map.naver.com/v5/entry/place/6667654321');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (34, 'keyword', '분당 미용실');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (34, 'shop_url', 'https://smartstore.naver.com/beauty/products/500001');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (35, 'keyword', '용산 전자제품');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (35, 'start_date', '2026-04-01');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (35, 'end_date', '2026-04-04');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (35, 'shop_url', 'https://smartstore.naver.com/tech/products/600001');

-- 블루광고주A 주문들 (36~39)
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (36, 'keyword', '합정 요가');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (36, 'start_date', '2026-04-11');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (36, 'end_date', '2026-04-25');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (36, 'place_url', 'https://map.naver.com/v5/entry/place/7778889990');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (37, 'keyword', '신촌 스터디카페');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (37, 'start_date', '2026-04-15');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (37, 'end_date', '2026-04-30');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (38, 'keyword', '건대 맛집');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (38, 'start_date', '2026-04-07');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (38, 'end_date', '2026-04-10');
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (38, 'place_url', 'https://map.naver.com/v5/entry/place/1112223330');

INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value) VALUES (39, 'keyword', '망원동 빵집');
