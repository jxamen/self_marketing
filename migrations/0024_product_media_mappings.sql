-- ─── 상품 × 매체 매핑 (weighted 분배) ───
-- 상품 하나당 여러 매체에 가중치로 분배.
-- weight 합계는 상품별 100 으로 강제 (application-level validator)
CREATE TABLE product_media_mappings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    media_id INTEGER NOT NULL,
    weight INTEGER NOT NULL DEFAULT 0 CHECK(weight >= 0 AND weight <= 100),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (media_id) REFERENCES media_sources(id) ON DELETE CASCADE
);

CREATE INDEX idx_pmm_product ON product_media_mappings(product_id);
CREATE INDEX idx_pmm_media ON product_media_mappings(media_id);
CREATE UNIQUE INDEX idx_pmm_product_media ON product_media_mappings(product_id, media_id);

-- ─── media_payload_fields 재구성: 매체 × 상품 조합 ───
-- 각 (매체, 상품) 조합마다 페이로드 필드 세트를 가진다.
-- 상품별 동적 필드(product_fields)와 매핑하기 위해 product_id 필요.
DROP TABLE IF EXISTS media_payload_fields;

CREATE TABLE media_payload_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    field_key TEXT NOT NULL,
    label TEXT NOT NULL,
    field_type TEXT NOT NULL,
    is_required INTEGER NOT NULL DEFAULT 0,
    value_source TEXT NOT NULL DEFAULT 'static'
        CHECK(value_source IN ('static', 'computed', 'from_product_field')),
    static_value TEXT,
    computed_key TEXT,
    product_field_key TEXT,
    transform TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (media_id) REFERENCES media_sources(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX idx_mpf_media ON media_payload_fields(media_id);
CREATE INDEX idx_mpf_product ON media_payload_fields(product_id);
CREATE UNIQUE INDEX idx_mpf_media_product_key ON media_payload_fields(media_id, product_id, field_key);
