-- client1@star-marketing.co.kr (userId=19, distributorId=1) 주문 시드
-- 다양한 상태, 기간, 상품으로 6개 주문

INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at)
VALUES
    (1, '19', 1, 100, 390, 39000, 'completed', 'standard', '19', datetime('now','-10 days')),
    (1, '19', 2, 200, 390, 78000, 'running',   'standard', '19', datetime('now','-5 days')),
    (1, '19', 4, 500, 390, 195000,'running',   'standard', '19', datetime('now','-2 days')),
    (1, '19', 5, 10,  13000, 130000,'reserved','standard', '19', datetime('now','-1 days')),
    (1, '19', 7, 300, 780, 234000,'pending',   'standard', '19', datetime('now')),
    (1, '19', 2, 50,  390, 19500, 'canceled',  'standard', '19', datetime('now','-15 days'));

-- client2 (userId=20) 주문 2개
INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at)
VALUES
    (1, '20', 1, 150, 390, 58500, 'completed','standard', '20', datetime('now','-7 days')),
    (1, '20', 4, 200, 390, 78000, 'running',  'standard', '20', datetime('now','-3 days'));

-- client1@bluereview.kr (userId=21, distributorId=2) 주문 2개 — distributor_products 존재 가정
-- 없으면 스킵되거나 에러. 실제로는 distributor=1 의 product 를 공유
INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, created_by, created_at)
VALUES
    (2, '21', 1, 80,  390, 31200, 'running',  'standard', '21', datetime('now','-4 days')),
    (2, '21', 2, 120, 390, 46800, 'pending',  'standard', '21', datetime('now','-1 days'));

-- order_field_values — 키워드 예시 (client1 첫 주문에 한해)
INSERT INTO order_field_values (order_id, field_key, field_value)
SELECT id, 'keyword', '강남 맛집' FROM orders WHERE client_id='19' AND status='completed' LIMIT 1;

INSERT INTO order_field_values (order_id, field_key, field_value)
SELECT id, 'keyword', '네이버 쇼핑 검색어' FROM orders WHERE client_id='19' AND status='running' LIMIT 1;
