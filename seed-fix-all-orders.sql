-- 모든 주문 × 상품 데이터 일괄 재정리
-- 단계:
--   1) orders.quantity = daily_qty × days
--   2) orders.total_price = unit_price × quantity
--   3) allocation.daily_quantity = ROUND(order.daily_qty × product.default_fulfillment / 100 × weight / sum_weights)
--   4) allocation.allocated_quantity = daily_quantity × days
--   5) allocation.start_date / end_date = 주문 실행기간 스냅샷
--   6) 소진 초과 allocation 은 is_active=0
--   7) 검증 리포트

-- ────────────────────────────────────────
-- 1) orders.quantity 재계산 (daily_qty + start/end 있는 주문만)
-- ────────────────────────────────────────
UPDATE orders
SET
    quantity = (
        SELECT CAST(d.field_value AS INTEGER) *
               CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER)
        FROM order_field_values d
        JOIN order_field_values s ON s.order_id = d.order_id AND s.field_key = 'start_date'
        JOIN order_field_values e ON e.order_id = d.order_id AND e.field_key = 'end_date'
        WHERE d.order_id = orders.id AND d.field_key = 'daily_qty'
    ),
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM order_field_values d
    JOIN order_field_values s ON s.order_id = d.order_id AND s.field_key = 'start_date'
    JOIN order_field_values e ON e.order_id = d.order_id AND e.field_key = 'end_date'
    WHERE d.order_id = orders.id AND d.field_key = 'daily_qty'
);

-- ────────────────────────────────────────
-- 2) orders.total_price 재계산 (daily_qty 있는 주문만)
-- ────────────────────────────────────────
UPDATE orders
SET total_price = unit_price * quantity,
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM order_field_values
    WHERE order_id = orders.id AND field_key = 'daily_qty'
);

-- ────────────────────────────────────────
-- 3) allocation.daily_quantity + 날짜 스냅샷
-- ────────────────────────────────────────
UPDATE order_media_allocations
SET
    daily_quantity = CAST(ROUND(
        (
            SELECT CAST(d.field_value AS REAL) * p.default_fulfillment / 100.0
            FROM orders o
            JOIN products p ON p.id = o.product_id
            JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
            WHERE o.id = order_media_allocations.order_id
        ) *
        order_media_allocations.weight * 1.0 /
        NULLIF(
            (SELECT SUM(weight) FROM order_media_allocations oma2 WHERE oma2.order_id = order_media_allocations.order_id),
            0
        )
    ) AS INTEGER),
    start_date = (SELECT field_value FROM order_field_values WHERE order_id = order_media_allocations.order_id AND field_key = 'start_date' LIMIT 1),
    end_date   = (SELECT field_value FROM order_field_values WHERE order_id = order_media_allocations.order_id AND field_key = 'end_date'   LIMIT 1),
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM orders o
    JOIN products p ON p.id = o.product_id
    JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
    WHERE o.id = order_media_allocations.order_id
);

-- ────────────────────────────────────────
-- 4) allocation.allocated_quantity = daily × days + 소진 체크
-- ────────────────────────────────────────
UPDATE order_media_allocations
SET
    allocated_quantity = daily_quantity * CAST((julianday(end_date) - julianday(start_date) + 1) AS INTEGER),
    is_active = CASE
        WHEN consumed_quantity >= daily_quantity * CAST((julianday(end_date) - julianday(start_date) + 1) AS INTEGER) THEN 0
        ELSE is_active
    END,
    updated_at = datetime('now')
WHERE start_date IS NOT NULL AND end_date IS NOT NULL;

-- ────────────────────────────────────────
-- 5) 검증 리포트
-- ────────────────────────────────────────
-- (A) orders: quantity = daily × days ±1 이내
SELECT
    'orders_quantity' AS check_name,
    COUNT(*) AS total,
    SUM(CASE WHEN ABS(o.quantity - CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER)) <= 1 THEN 1 ELSE 0 END) AS ok,
    SUM(CASE WHEN ABS(o.quantity - CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER)) > 1 THEN 1 ELSE 0 END) AS mismatched
FROM orders o
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
JOIN order_field_values s ON s.order_id = o.id AND s.field_key = 'start_date'
JOIN order_field_values e ON e.order_id = o.id AND e.field_key = 'end_date';

-- (B) orders: total_price = unit_price × quantity
SELECT
    'orders_total_price' AS check_name,
    COUNT(*) AS total,
    SUM(CASE WHEN ABS(o.total_price - o.unit_price * o.quantity) <= 1 THEN 1 ELSE 0 END) AS ok,
    SUM(CASE WHEN ABS(o.total_price - o.unit_price * o.quantity) > 1 THEN 1 ELSE 0 END) AS mismatched
FROM orders o
WHERE EXISTS (SELECT 1 FROM order_field_values WHERE order_id = o.id AND field_key = 'daily_qty');

-- (C) allocation: allocated = daily × days
SELECT
    'alloc_total' AS check_name,
    COUNT(*) AS total,
    SUM(CASE WHEN ABS(a.allocated_quantity - a.daily_quantity * CAST((julianday(a.end_date) - julianday(a.start_date) + 1) AS INTEGER)) <= 1 THEN 1 ELSE 0 END) AS ok,
    SUM(CASE WHEN ABS(a.allocated_quantity - a.daily_quantity * CAST((julianday(a.end_date) - julianday(a.start_date) + 1) AS INTEGER)) > 1 THEN 1 ELSE 0 END) AS mismatched
FROM order_media_allocations a
WHERE a.start_date IS NOT NULL AND a.end_date IS NOT NULL;

-- (D) allocation: 주문당 daily 합 ≈ order.daily_qty × ff / 100
SELECT
    'alloc_daily_sum' AS check_name,
    COUNT(DISTINCT o.id) AS orders_with_alloc,
    SUM(CASE WHEN ABS(
        (SELECT COALESCE(SUM(daily_quantity), 0) FROM order_media_allocations WHERE order_id = o.id)
        - CAST(d.field_value AS REAL) * p.default_fulfillment / 100.0
    ) <= 2 THEN 1 ELSE 0 END) AS ok_within_2,
    SUM(CASE WHEN ABS(
        (SELECT COALESCE(SUM(daily_quantity), 0) FROM order_media_allocations WHERE order_id = o.id)
        - CAST(d.field_value AS REAL) * p.default_fulfillment / 100.0
    ) > 2 THEN 1 ELSE 0 END) AS off
FROM orders o
JOIN products p ON p.id = o.product_id
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
WHERE EXISTS (SELECT 1 FROM order_media_allocations WHERE order_id = o.id);

-- (E) 최종 샘플 5건
SELECT
    o.id AS order_id,
    o.quantity AS order_total,
    d.field_value AS order_daily,
    p.default_fulfillment AS ff,
    a.media_id,
    m.code AS media_code,
    a.weight,
    a.daily_quantity AS alloc_daily,
    a.allocated_quantity AS alloc_total,
    a.start_date, a.end_date
FROM orders o
JOIN products p ON p.id = o.product_id
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
LEFT JOIN order_media_allocations a ON a.order_id = o.id
LEFT JOIN media_sources m ON m.id = a.media_id
ORDER BY o.id DESC, a.weight DESC
LIMIT 10;
