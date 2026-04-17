-- 미션 페이지 빌더 (슬롯 기반) — 3층 분리: 콘텐츠(슬롯) / 구조(템플릿) / 디자인(테마)
-- 관련 설계: 기획서 4.11 / 8B 의 축소판 (슬롯 기반). 블록 조합형은 Phase 2 고급 모드로 확장.

CREATE TABLE mission_page_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    mission_type TEXT NOT NULL CHECK (mission_type IN ('QUIZ', 'CAPTURE_VERIFY')),
    name TEXT NOT NULL,
    description TEXT,
    slot_schema_json TEXT NOT NULL,
    supported_themes_json TEXT,
    is_system INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX uq_mission_templates_code ON mission_page_templates(code);
CREATE INDEX idx_mission_templates_type ON mission_page_templates(mission_type, is_active);

CREATE TABLE mission_page_themes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    supported_mission_types_json TEXT NOT NULL,
    config_json TEXT,
    thumbnail_url TEXT,
    is_system INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX uq_mission_themes_code ON mission_page_themes(code);

CREATE TABLE mission_pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    template_code TEXT NOT NULL,
    theme_code TEXT NOT NULL,
    mission_type TEXT NOT NULL CHECK (mission_type IN ('QUIZ', 'CAPTURE_VERIFY')),
    title TEXT NOT NULL,
    slots_json TEXT NOT NULL DEFAULT '{}',
    theme_override_json TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    current_version INTEGER NOT NULL DEFAULT 0,
    published_at TEXT,
    created_by INTEGER,
    updated_by INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_mission_pages_product ON mission_pages(product_id);
CREATE INDEX idx_mission_pages_template ON mission_pages(template_code);
CREATE INDEX idx_mission_pages_status ON mission_pages(status);

CREATE TABLE mission_page_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL,
    version_no INTEGER NOT NULL,
    template_code TEXT NOT NULL,
    theme_code TEXT NOT NULL,
    mission_type TEXT NOT NULL,
    title TEXT NOT NULL,
    slots_json TEXT NOT NULL,
    theme_override_json TEXT,
    published_by INTEGER,
    published_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX uq_mission_page_versions ON mission_page_versions(page_id, version_no);
CREATE INDEX idx_mission_page_versions_page ON mission_page_versions(page_id);
