-- 세부 주문서 재분배 (일수량 기준)
-- 공식:
--   daily_quantity = ROUND(order.daily_qty × product.default_fulfillment / 100 × weight / sum_weights)
--   allocated_quantity = daily_quantity × days
--   start_date / end_date = 주문 실행기간 복사
--
-- 예) 주문 149: daily_qty=25, ff=50, 매체 2개(50/50)
--   daily per media = 25 × 0.5 × 0.5 = 6.25 → 6
--   allocated_quantity = 6 × 30 = 180
--   start_date = 2026-04-01, end_date = 2026-04-30

-- ────────────────────────────────────────
-- 재계산 (단일 UPDATE — 상관 서브쿼리로 각 행마다 계산)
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
    end_date   = (SELECT field_value FROM order_field_values WHERE order_id = order_media_allocations.order_id AND field_key = 'end_date' LIMIT 1),
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM orders o
    JOIN products p ON p.id = o.product_id
    JOIN order_field_values d ON d.order_id = o.id AND d.field_key = 'daily_qty'
    WHERE o.id = order_media_allocations.order_id
);

-- allocated_quantity = daily × days (days = end - start + 1)
UPDATE order_media_allocations
SET
    allocated_quantity = daily_quantity * CAST(
        (julianday(end_date) - julianday(start_date) + 1) AS INTEGER
    ),
    -- 소진이 새 총량 초과 시 is_active=0
    is_active = CASE
        WHEN consumed_quantity >= daily_quantity * CAST((julianday(end_date) - julianday(start_date) + 1) AS INTEGER) THEN 0
        ELSE is_active
    END,
    updated_at = datetime('now')
WHERE start_date IS NOT NULL AND end_date IS NOT NULL;

-- ────────────────────────────────────────
-- 검증: 주문 149, 143, 100 샘플
-- ────────────────────────────────────────
SELECT
    a.order_id,
    m.code AS media_code,
    a.weight,
    a.daily_quantity AS daily,
    a.allocated_quantity AS total,
    a.consumed_quantity AS consumed,
    a.start_date, a.end_date,
    p.default_fulfillment AS ff,
    (SELECT field_value FROM order_field_values WHERE order_id = a.order_id AND field_key = 'daily_qty' LIMIT 1) AS order_daily
FROM order_media_allocations a
LEFT JOIN media_sources m ON m.id = a.media_id
JOIN orders o ON o.id = a.order_id
JOIN products p ON p.id = o.product_id
WHERE a.order_id IN (149, 143, 100)
ORDER BY a.order_id, a.weight DESC;
