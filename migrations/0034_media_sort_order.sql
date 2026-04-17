-- 매체 순서 관리 — media_sources 에 sort_order 컬럼 추가
-- 기존 데이터는 id 순서로 초기값 부여

ALTER TABLE media_sources ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

UPDATE media_sources SET sort_order = id;

CREATE INDEX IF NOT EXISTS idx_media_sources_sort ON media_sources(sort_order);
