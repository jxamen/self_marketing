-- client.local 을 스타마케팅 총판(id=1) 으로 재매핑
-- 기존 seoul.local:3001 → client.local:3001 로 domain 이동
-- 빈 로컬테스트 총판(id=6) 은 domain NULL 로 soft-retire (유저 FK 보존)

UPDATE distributors SET domain = NULL, updated_at = datetime('now') WHERE id = 6;
UPDATE distributors SET domain = 'client.local:3001', updated_at = datetime('now') WHERE id = 1;

-- 확인
SELECT id, name, domain, status FROM distributors ORDER BY id;
