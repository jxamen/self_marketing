-- ─── 매체 담당자 연결 ───
-- manager_user_id: 매체 담당자(보통 media_user role) — 사용량 확인/비용 청구용
ALTER TABLE media_sources ADD COLUMN manager_user_id INTEGER;
CREATE INDEX idx_media_manager ON media_sources(manager_user_id);
