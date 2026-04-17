-- ───────────────────────────────────────────────
-- 리뷰어 프로필 (users 확장)
-- ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviewer_profiles (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL,
    real_name_enc         TEXT,
    resident_id_hash      TEXT,
    bank_name             TEXT,
    bank_account_enc      TEXT,
    bank_holder_enc       TEXT,
    zipcode               TEXT,
    address_enc           TEXT,
    address_detail_enc    TEXT,
    recipient_name_enc    TEXT,
    recipient_phone_enc   TEXT,
    blog_url              TEXT,
    instagram_id          TEXT,
    youtube_url           TEXT,
    tiktok_id             TEXT,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviewer_profile_user ON reviewer_profiles (user_id);

-- ───────────────────────────────────────────────
-- 리뷰어 포인트 원장 (append-only)
-- ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviewer_points_ledger (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    reviewer_id     INTEGER NOT NULL,
    type            TEXT    NOT NULL,
    amount          INTEGER NOT NULL,
    balance_after   INTEGER NOT NULL,
    reference_type  TEXT,
    reference_id    INTEGER,
    description     TEXT,
    actor_id        INTEGER,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rv_ledger_reviewer ON reviewer_points_ledger (reviewer_id);
CREATE INDEX IF NOT EXISTS idx_rv_ledger_created  ON reviewer_points_ledger (created_at);
CREATE INDEX IF NOT EXISTS idx_rv_ledger_ref      ON reviewer_points_ledger (reference_type, reference_id);

-- ───────────────────────────────────────────────
-- 체험단 본체
-- ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS experience_campaigns (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_scope     TEXT    NOT NULL,
    distributor_id  INTEGER,
    created_by      INTEGER NOT NULL,
    title           TEXT    NOT NULL,
    type            TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'draft',
    recruit_count   INTEGER NOT NULL,
    recruit_start   TEXT    NOT NULL,
    recruit_end     TEXT    NOT NULL,
    offer_name      TEXT    NOT NULL,
    offer_value     INTEGER NOT NULL DEFAULT 0,
    reward_points   INTEGER NOT NULL DEFAULT 0,
    product_url     TEXT,
    thumbnail_key   TEXT,
    description     TEXT,
    canceled_at     TEXT,
    cancel_reason   TEXT,
    completed_at    TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_exp_campaigns_owner   ON experience_campaigns (owner_scope, distributor_id);
CREATE INDEX IF NOT EXISTS idx_exp_campaigns_status  ON experience_campaigns (status);
CREATE INDEX IF NOT EXISTS idx_exp_campaigns_recruit ON experience_campaigns (recruit_start, recruit_end);

-- 소개 이미지
CREATE TABLE IF NOT EXISTS experience_campaign_images (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER NOT NULL,
    file_key    TEXT    NOT NULL,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_exp_images_campaign ON experience_campaign_images (campaign_id, sort_order);

-- 신청
CREATE TABLE IF NOT EXISTS experience_applications (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id          INTEGER NOT NULL,
    reviewer_id          INTEGER NOT NULL,
    message              TEXT,
    status               TEXT    NOT NULL DEFAULT 'applied',
    selected_at          TEXT,
    rejected_at          TEXT,
    shipped_at           TEXT,
    delivered_at         TEXT,
    submitted_at         TEXT,
    approved_at          TEXT,
    tracking_carrier     TEXT,
    tracking_number      TEXT,
    submit_url           TEXT,
    submit_memo          TEXT,
    reward_points_paid   INTEGER,
    reward_ledger_id     INTEGER,
    canceled_at          TEXT,
    created_at           TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at           TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_exp_app_campaign  ON experience_applications (campaign_id);
CREATE INDEX IF NOT EXISTS idx_exp_app_reviewer  ON experience_applications (reviewer_id);
CREATE INDEX IF NOT EXISTS idx_exp_app_status    ON experience_applications (status);

-- 메시지 로그 (append-only)
CREATE TABLE IF NOT EXISTS experience_messages (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id         INTEGER NOT NULL,
    application_id      INTEGER,
    channel             TEXT    NOT NULL,
    template_code       TEXT,
    subject             TEXT,
    body                TEXT    NOT NULL,
    recipient_contact   TEXT,
    status              TEXT    NOT NULL DEFAULT 'sent',
    external_request_id TEXT,
    error_message       TEXT,
    sent_by             INTEGER,
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_exp_msg_campaign    ON experience_messages (campaign_id);
CREATE INDEX IF NOT EXISTS idx_exp_msg_application ON experience_messages (application_id);
CREATE INDEX IF NOT EXISTS idx_exp_msg_created     ON experience_messages (created_at);
