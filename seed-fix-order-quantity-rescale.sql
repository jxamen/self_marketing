-- 주문 수량 재계산 — 시드 생성 시 버그로 quantity = daily_qty × 10 으로 저장된 것을
-- daily_qty × (end_date - start_date + 1) 로 재계산.
--
-- 절차:
-- 1) order_media_allocations.allocated_quantity 를 새 주문 수량 비율로 먼저 스케일
--    (orders.quantity 가 바뀌기 전에 old 값을 참조해야 하므로 먼저 실행)
-- 2) orders.quantity 재계산
-- 3) orders.total_price = unit_price × 새 quantity 재계산
-- 4) 검증 쿼리

-- ────────────────────────────────────────
-- 0) 적용 전 Before/After 미리보기 (주문 10건)
-- ────────────────────────────────────────
SELECT
    o.id,
    o.quantity AS before_qty,
    CAST(d.field_value AS INTEGER) AS daily_qty,
    CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER) AS days,
    CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER) AS after_qty,
    o.total_price AS before_total,
    o.unit_price * CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER) AS after_total
FROM orders o
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
JOIN order_field_values s ON s.order_id = o.id AND s.field_key = 'start_date'
JOIN order_field_values e ON e.order_id = o.id AND e.field_key = 'end_date'
ORDER BY o.id DESC
LIMIT 10;

-- ────────────────────────────────────────
-- 1) allocation 의 allocated_quantity 를 먼저 스케일
--    new_alloc = round(old_alloc × new_order_qty / old_order_qty)
--    consumed_quantity 는 실 참여량이므로 건드리지 않음.
-- ────────────────────────────────────────
UPDATE order_media_allocations
SET
    allocated_quantity = CAST(ROUND(
        allocated_quantity * 1.0 *
        (
            SELECT CAST(d.field_value AS INTEGER) *
                   CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER)
            FROM order_field_values d
            JOIN order_field_values s ON s.order_id = d.order_id AND s.field_key = 'start_date'
            JOIN order_field_values e ON e.order_id = d.order_id AND e.field_key = 'end_date'
            WHERE d.order_id = order_media_allocations.order_id AND d.field_key = 'daily_qty'
        )
        /
        (SELECT quantity FROM orders WHERE id = order_media_allocations.order_id)
    ) AS INTEGER),
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM order_field_values d
    JOIN order_field_values s ON s.order_id = d.order_id AND s.field_key = 'start_date'
    JOIN order_field_values e ON e.order_id = d.order_id AND e.field_key = 'end_date'
    WHERE d.order_id = order_media_allocations.order_id AND d.field_key = 'daily_qty'
);

-- ────────────────────────────────────────
-- 2) orders.quantity 재계산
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
-- 3) orders.total_price = unit_price × 새 quantity
-- ────────────────────────────────────────
UPDATE orders
SET total_price = unit_price * quantity,
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM order_field_values
    WHERE order_id = orders.id AND field_key = 'daily_qty'
);

-- ────────────────────────────────────────
-- 4) 검증: daily_qty × days === quantity 여야 함
-- ────────────────────────────────────────
SELECT
    COUNT(*) AS total_checked,
    SUM(CASE WHEN o.quantity = CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER) THEN 1 ELSE 0 END) AS matching,
    SUM(CASE WHEN o.quantity <> CAST(d.field_value AS INTEGER) * CAST((julianday(e.field_value) - julianday(s.field_value) + 1) AS INTEGER) THEN 1 ELSE 0 END) AS mismatched
FROM orders o
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
JOIN order_field_values s ON s.order_id = o.id AND s.field_key = 'start_date'
JOIN order_field_values e ON e.order_id = o.id AND e.field_key = 'end_date';

-- 변경 후 주문 10건 확인
SELECT
    o.id, o.quantity, o.unit_price, o.total_price,
    d.field_value AS daily_qty,
    s.field_value AS start_date,
    e.field_value AS end_date
FROM orders o
JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
JOIN order_field_values s ON s.order_id = o.id AND s.field_key = 'start_date'
JOIN order_field_values e ON e.order_id = o.id AND e.field_key = 'end_date'
ORDER BY o.id DESC
LIMIT 10;

-- allocation 합계 검증: 각 주문의 allocated_quantity 합 ≒ orders.quantity
SELECT
    o.id AS order_id,
    o.quantity AS order_qty,
    COALESCE(SUM(a.allocated_quantity), 0) AS alloc_sum,
    o.quantity - COALESCE(SUM(a.allocated_quantity), 0) AS diff
FROM orders o
LEFT JOIN order_media_allocations a ON a.order_id = o.id
GROUP BY o.id
HAVING alloc_sum > 0 AND ABS(diff) > 1
LIMIT 10;
