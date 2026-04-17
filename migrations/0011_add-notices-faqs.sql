-- 공지사항 / FAQ 테이블 추가
-- audience: "distributor" (HQ→총판) | "client" (총판→클라이언트)
-- client audience 일 때 distributor_id 필수 (앱 레벨에서 검증)

CREATE TABLE IF NOT EXISTS notices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audience TEXT NOT NULL CHECK (audience IN ('distributor', 'client')),
    distributor_id INTEGER,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    is_published INTEGER NOT NULL DEFAULT 1,
    published_at TEXT,
    author_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notices_audience ON notices (audience, distributor_id);
CREATE INDEX IF NOT EXISTS idx_notices_published ON notices (is_published, created_at);

CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audience TEXT NOT NULL CHECK (audience IN ('distributor', 'client')),
    distributor_id INTEGER,
    category TEXT,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_faqs_audience ON faqs (audience, distributor_id);
CREATE INDEX IF NOT EXISTS idx_faqs_sort ON faqs (sort_order);
