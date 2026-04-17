-- 동적 필드 그룹화

-- 1) 그룹 테이블
CREATE TABLE product_field_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    code TEXT NOT NULL,                              -- 'basic' | 'schedule_quantity' | 'custom_xxx'
    name TEXT NOT NULL,                              -- 표시명
    description TEXT,
    is_system INTEGER NOT NULL DEFAULT 0,            -- 1 = 일정·수량 같은 시스템 그룹 (삭제 불가)
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_pfg_product_code ON product_field_groups(product_id, code);
CREATE INDEX idx_pfg_product_order ON product_field_groups(product_id, sort_order);

-- 2) 동적 필드에 그룹 FK 추가
ALTER TABLE product_fields ADD COLUMN group_id INTEGER;
CREATE INDEX idx_pf_group ON product_fields(group_id);

-- 3) 상품 단위 렌더 모드
ALTER TABLE products ADD COLUMN field_render_mode TEXT NOT NULL DEFAULT 'inline'
    CHECK(field_render_mode IN ('inline', 'step'));

-- 4) 기존 상품 각각에 기본 그룹 자동 생성 (basic, schedule_quantity)
INSERT INTO product_field_groups (product_id, code, name, is_system, sort_order)
SELECT id, 'basic',              '기본 정보',  0, 0 FROM products;
INSERT INTO product_field_groups (product_id, code, name, is_system, sort_order)
SELECT id, 'schedule_quantity',  '일정 · 수량', 1, 1 FROM products;

-- 5) 기존 필드를 그룹에 자동 배정
--    start_date/end_date/daily_qty → schedule_quantity
UPDATE product_fields
SET group_id = (
    SELECT g.id FROM product_field_groups g
    WHERE g.product_id = product_fields.product_id AND g.code = 'schedule_quantity'
)
WHERE field_key IN ('start_date', 'end_date', 'daily_qty');

--    나머지 → basic
UPDATE product_fields
SET group_id = (
    SELECT g.id FROM product_field_groups g
    WHERE g.product_id = product_fields.product_id AND g.code = 'basic'
)
WHERE group_id IS NULL;
