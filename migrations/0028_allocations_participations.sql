-- orders 실행기간 필드 추가
ALTER TABLE orders ADD COLUMN start_date TEXT;
ALTER TABLE orders ADD COLUMN end_date TEXT;

-- 주문 × 매체 할당 (미션 송출 단위)
CREATE TABLE order_media_allocations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    media_id INTEGER NOT NULL,
    weight INTEGER NOT NULL,
    allocated_quantity INTEGER NOT NULL,
    consumed_quantity INTEGER NOT NULL DEFAULT 0,
    unit_cost REAL NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_oma_order_media ON order_media_allocations(order_id, media_id);
CREATE INDEX idx_oma_order ON order_media_allocations(order_id);
CREATE INDEX idx_oma_media ON order_media_allocations(media_id);
CREATE INDEX idx_oma_active ON order_media_allocations(is_active);

-- 매체 참여 로그 (append-only)
CREATE TABLE media_participations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    allocation_id INTEGER NOT NULL,
    order_id INTEGER NOT NULL,
    media_id INTEGER NOT NULL,
    external_user_key TEXT,
    external_transaction_id TEXT,
    unit_cost REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','pending','rejected')),
    ip_address TEXT,
    raw_payload TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_mp_allocation ON media_participations(allocation_id);
CREATE INDEX idx_mp_order ON media_participations(order_id);
CREATE INDEX idx_mp_media ON media_participations(media_id);
CREATE INDEX idx_mp_created ON media_participations(created_at);
CREATE UNIQUE INDEX idx_mp_media_tx ON media_participations(media_id, external_transaction_id);
