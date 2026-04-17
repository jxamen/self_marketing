-- 미션 엔트리 방식(entry methods) 카탈로그 + 상품별 가중치
-- ─────────────────────────────────────────────────────────
-- 엔트리 방식은 시스템 기본값 5개로 시작하지만, 운영자가 자유롭게
-- 추가/삭제 가능. 상품에는 활성 방식들의 가중치 배열을 JSON 으로 저장.

CREATE TABLE mission_entry_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    -- 앱 스킴(선택) 예: naversearchapp://inappbrowser?url={encoded_url}&target=new&version=6
    scheme_template TEXT,
    -- 웹 fallback URL 예: https://m.search.naver.com/search.naver?query={keyword}
    fallback_url_template TEXT NOT NULL,
    -- 스킴 안에 인코딩해서 넣는 실제 타겟 URL (scheme_template 안 {encoded_url} 자리)
    -- 예: https://m.search.naver.com/search.naver?query={keyword}
    target_url_template TEXT,
    is_system INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX uq_mission_entry_methods_code ON mission_entry_methods(code);
CREATE INDEX idx_mission_entry_methods_active ON mission_entry_methods(is_active);

-- 상품에 시작 방식 가중치 JSON 컬럼 추가
-- 예: [{"methodCode":"naver_app_random","weight":50},{"methodCode":"naver_web_random","weight":30}]
-- weight 합은 100 강제 (서비스 레이어 검증)
ALTER TABLE products ADD COLUMN start_method_ratios TEXT;
