-- ─── 매체 확장: 운영 모드 + IP 화이트리스트 ───
-- operation_mode: self = 우리가 랜딩 운영 (월말 정산), partner = 매체사가 직접 랜딩 운영 (사전 충전)
ALTER TABLE media_sources ADD COLUMN operation_mode TEXT NOT NULL DEFAULT 'self'
    CHECK(operation_mode IN ('self', 'partner'));

-- 매체 호출 허용 IP (csv 또는 json 배열)
ALTER TABLE media_sources ADD COLUMN allowed_ips TEXT;

-- ─── 매체별 포스트백 페이로드 필드 정의 (field_mapping_json 정상화) ───
-- 매체 1개당 N개 필드. 기존 동적 필드 시스템(FIELD_TYPES)과 동일 enum 재사용.
-- value_source:
--   static            = 고정값 (static_value 사용)
--   computed          = 시스템 계산값 (computed_key: order_id, participation_id, now_iso, hmac_sig 등)
--   from_product_field = 상품 동적 필드값 (product_field_key 가 product_fields.field_key 참조)
CREATE TABLE media_payload_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL,
    field_key TEXT NOT NULL,                -- 매체 API 페이로드의 키 이름
    label TEXT NOT NULL,                    -- 어드민 표시명
    field_type TEXT NOT NULL,               -- TEXT/NUMBER/URL/DATE/JSON 등 (FIELD_TYPES enum)
    is_required INTEGER NOT NULL DEFAULT 0,
    value_source TEXT NOT NULL DEFAULT 'static'
        CHECK(value_source IN ('static', 'computed', 'from_product_field')),
    static_value TEXT,                      -- value_source=static 시 사용
    computed_key TEXT,                      -- value_source=computed 시 사용 (예: 'order_id')
    product_field_key TEXT,                 -- value_source=from_product_field 시 사용
    transform TEXT,                         -- 변환 enum (uppercase, format_date, json_array_first 등)
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (media_id) REFERENCES media_sources(id) ON DELETE CASCADE
);

CREATE INDEX idx_mpf_media ON media_payload_fields(media_id);
CREATE UNIQUE INDEX idx_mpf_media_key ON media_payload_fields(media_id, field_key);
