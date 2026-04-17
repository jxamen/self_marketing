-- 총판별 URL 별칭
CREATE TABLE IF NOT EXISTS distributor_url_aliases (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    distributor_id  INTEGER NOT NULL,
    section         TEXT    NOT NULL,
    canonical       TEXT    NOT NULL,
    alias           TEXT    NOT NULL,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_by      INTEGER,
    updated_by      INTEGER,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_url_alias_canonical
    ON distributor_url_aliases (distributor_id, section, canonical);

CREATE UNIQUE INDEX IF NOT EXISTS idx_url_alias_alias
    ON distributor_url_aliases (distributor_id, section, alias);

CREATE INDEX IF NOT EXISTS idx_url_alias_distributor
    ON distributor_url_aliases (distributor_id);
