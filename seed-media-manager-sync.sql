-- media_sources.manager_user_id ↔ users.media_id 양방향 동기화
-- 기존 꼬인 레코드 정리 + 올바른 매니저 계정 연결

-- 1) 각 매체의 공식 담당자 계정을 email 로 확정 지정
UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@gravity.media'),
    updated_at = datetime('now')
WHERE code = 'gravity';

UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@adpopcon.media'),
    updated_at = datetime('now')
WHERE code = 'adpopcon';

UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@blog-review.media'),
    updated_at = datetime('now')
WHERE code = 'blog_review';

-- 2) 반대 방향: users.media_id 를 manager_user_id 기준으로 정규화
--    - 현재 매체 담당자인 유저는 그 매체 id 로 매핑
UPDATE users
SET media_id = (SELECT m.id FROM media_sources m WHERE m.manager_user_id = users.id),
    updated_at = datetime('now')
WHERE users.role = 'media_user'
  AND EXISTS (SELECT 1 FROM media_sources m WHERE m.manager_user_id = users.id);

-- 3) 역정규화: 담당자 아닌데 media_id 값이 남아있는 유저는 null 처리
--    (고아 참조 제거)
UPDATE users
SET media_id = NULL,
    updated_at = datetime('now')
WHERE users.role = 'media_user'
  AND users.media_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM media_sources m WHERE m.manager_user_id = users.id);

-- 4) 확인
SELECT
    m.id AS media_id, m.code, m.name, m.manager_user_id,
    u.email AS manager_email, u.media_id AS user_media_id,
    CASE WHEN m.manager_user_id = u.id AND m.id = u.media_id THEN 'OK' ELSE 'MISMATCH' END AS sync
FROM media_sources m
LEFT JOIN users u ON m.manager_user_id = u.id
WHERE m.manager_user_id IS NOT NULL
ORDER BY m.id;
