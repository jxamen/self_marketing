-- 세부 주문서(allocation) 할당량 재분배
-- 공식: allocated_quantity = round(order.quantity × product.default_fulfillment / 100 × weight / sum_of_weights_per_order)
-- 보존: media_id, weight, unit_cost(스냅샷), consumed_quantity(실 참여), is_active

-- ────────────────────────────────────────
-- 0) Before 미리보기
-- ────────────────────────────────────────
SELECT
    a.order_id,
    a.media_id,
    m.code AS media_code,
    a.weight,
    a.allocated_quantity AS before_alloc,
    o.quantity AS order_qty,
    p.default_fulfillment AS ff_pct,
    (SELECT SUM(weight) FROM order_media_allocations WHERE order_id = a.order_id) AS sum_w,
    CAST(ROUND(o.quantity * p.default_fulfillment / 100.0 * a.weight / (SELECT SUM(weight) FROM order_media_allocations WHERE order_id = a.order_id)) AS INTEGER) AS expected_alloc
FROM order_media_allocations a
JOIN orders o ON o.id = a.order_id
JOIN products p ON p.id = o.product_id
LEFT JOIN media_sources m ON m.id = a.media_id
WHERE a.order_id IN (100, 101, 143, 149)
ORDER BY a.order_id, a.weight DESC;

-- ────────────────────────────────────────
-- 1) 재분배 실행
--    allocated_quantity = ROUND(order.quantity × ff / 100 × weight / sum_weights)
-- ────────────────────────────────────────
UPDATE order_media_allocations
SET
    allocated_quantity = CAST(ROUND(
        (
            SELECT o.quantity * p.default_fulfillment / 100.0
            FROM orders o
            JOIN products p ON p.id = o.product_id
            WHERE o.id = order_media_allocations.order_id
        ) * order_media_allocations.weight * 1.0 /
        NULLIF(
            (SELECT SUM(weight) FROM order_media_allocations oma2 WHERE oma2.order_id = order_media_allocations.order_id),
            0
        )
    ) AS INTEGER),
    -- 소진이 새 할당량을 초과하면 is_active=0 (소진 처리)
    is_active = CASE
        WHEN consumed_quantity >= CAST(ROUND(
            (
                SELECT o.quantity * p.default_fulfillment / 100.0
                FROM orders o
                JOIN products p ON p.id = o.product_id
                WHERE o.id = order_media_allocations.order_id
            ) * order_media_allocations.weight * 1.0 /
            NULLIF(
                (SELECT SUM(weight) FROM order_media_allocations oma2 WHERE oma2.order_id = order_media_allocations.order_id),
                0
            )
        ) AS INTEGER) THEN 0
        ELSE is_active
    END,
    updated_at = datetime('now')
WHERE EXISTS (
    SELECT 1 FROM orders o
    JOIN products p ON p.id = o.product_id
    WHERE o.id = order_media_allocations.order_id
);

-- ────────────────────────────────────────
-- 2) 검증
-- ────────────────────────────────────────
-- After 미리보기 (sample orders)
SELECT
    a.order_id,
    m.code AS media_code,
    a.weight,
    a.allocated_quantity,
    a.consumed_quantity,
    a.is_active
FROM order_media_allocations a
LEFT JOIN media_sources m ON m.id = a.media_id
WHERE a.order_id IN (100, 101, 143, 149)
ORDER BY a.order_id, a.weight DESC;

-- 정합성 체크: 주문별 alloc_sum 가 order.quantity × ff / 100 과 ±1 이내
SELECT
    COUNT(*) AS orders_checked,
    SUM(CASE WHEN ABS(alloc_sum - expected) <= 1 THEN 1 ELSE 0 END) AS ok_count,
    SUM(CASE WHEN ABS(alloc_sum - expected) > 1 THEN 1 ELSE 0 END) AS off_count
FROM (
    SELECT
        o.id,
        COALESCE(SUM(a.allocated_quantity), 0) AS alloc_sum,
        CAST(ROUND(o.quantity * p.default_fulfillment / 100.0) AS INTEGER) AS expected
    FROM orders o
    JOIN products p ON p.id = o.product_id
    LEFT JOIN order_media_allocations a ON a.order_id = o.id
    GROUP BY o.id
    HAVING COUNT(a.id) > 0
);
