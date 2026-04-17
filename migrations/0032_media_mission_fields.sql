-- 매체별 미션 리스트 응답 필드 정의
-- ─────────────────────────────────────────────────────────────
-- 각 매체마다 요구하는 미션 리스트 JSON 필드 구조가 다름.
-- 포스트백(media_payload_fields) 과 동일한 구조로, 상품 단위 또는
-- 전역(product_id=NULL) 으로 필드 세트를 관리.
--
-- value_source:
--   static              — static_value 그대로
--   computed            — 엔진이 제공하는 계산값 (computed_key 로 지정)
--   from_product_field  — 주문 동적 필드값 (product_field_key)
--
-- computed_key 카탈로그(Service 에서 해석):
--   allocation_id / order_id / campaign_id / campaign_code
--   product_id / product_type / product_title / sub_type_code / description
--   title_with_keyword / price / sort_method / daily_max / rejoin_limit
--   weight / remaining_qty / allocated_qty / consumed_qty / start_date / end_date

CREATE TABLE media_mission_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL,
    product_id INTEGER,
    field_key TEXT NOT NULL,
    label TEXT,
    field_type TEXT NOT NULL DEFAULT 'STRING',
    is_required INTEGER NOT NULL DEFAULT 0,
    value_source TEXT NOT NULL CHECK (value_source IN ('static', 'computed', 'from_product_field')),
    static_value TEXT,
    computed_key TEXT,
    product_field_key TEXT,
    transform TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- (media, product, field_key) 유니크 — NULL product 는 전역 기본값
CREATE UNIQUE INDEX uq_media_mission_fields_scope ON media_mission_fields(media_id, COALESCE(product_id, -1), field_key);
CREATE INDEX idx_media_mission_fields_media ON media_mission_fields(media_id);
CREATE INDEX idx_media_mission_fields_product ON media_mission_fields(product_id);
