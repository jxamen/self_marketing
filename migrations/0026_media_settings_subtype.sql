-- ─── 단가 단일화: (매체 × 세부유형)으로 통일 ───
-- product_media_mappings.unit_price 제거 (단가는 media_product_settings 로 이동)
ALTER TABLE product_media_mappings DROP COLUMN unit_price;

-- ─── media_product_settings 키를 (media_id, sub_type_code) 로 변경 ───
-- 기존 데이터는 폐기 (운영 데이터 없음 가정)
DROP TABLE IF EXISTS media_product_settings;

CREATE TABLE media_product_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL,
    sub_type_code TEXT NOT NULL,                  -- product_sub_types.code
    product_type_code TEXT NOT NULL,              -- 빠른 필터용 (sub_type 의 type)
    api_enabled INTEGER NOT NULL DEFAULT 1,
    sort_method TEXT NOT NULL DEFAULT 'sequential'
        CHECK(sort_method IN ('sequential', 'random', 'place_sort', 'least_participation')),
    daily_max_participation INTEGER NOT NULL DEFAULT 5,
    rejoin_limit_days INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (media_id) REFERENCES media_sources(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX idx_mps_media_subtype ON media_product_settings(media_id, sub_type_code);
CREATE INDEX idx_mps_media ON media_product_settings(media_id);
CREATE INDEX idx_mps_subtype ON media_product_settings(sub_type_code);
