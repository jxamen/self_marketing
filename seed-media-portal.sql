-- Media Portal 담당자 시드
-- 비밀번호: test1234 (PBKDF2)
--
-- 실행: npx wrangler d1 execute DB --local --file=seed-media-portal.sql

-- 1) Gravity 담당자
INSERT OR IGNORE INTO users (email, password_hash, role, name, status, media_id, email_verified_at)
VALUES (
    'manager@gravity.media',
    '213a06db50f0ef551f7321b79da589fe:ec5e9572164cf316e2322369795479ffd68686b45f5ab999e8d3a5d53899aa9c',
    'media_user',
    '그래비티담당자',
    'active',
    (SELECT id FROM media_sources WHERE code = 'gravity'),
    datetime('now')
);

UPDATE users
SET media_id = (SELECT id FROM media_sources WHERE code = 'gravity'),
    updated_at = datetime('now')
WHERE email = 'manager@gravity.media' AND media_id IS NULL;

UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@gravity.media'),
    updated_at = datetime('now')
WHERE code = 'gravity';

-- 2) Adpopcon 담당자
INSERT OR IGNORE INTO users (email, password_hash, role, name, status, media_id, email_verified_at)
VALUES (
    'manager@adpopcon.media',
    '213a06db50f0ef551f7321b79da589fe:ec5e9572164cf316e2322369795479ffd68686b45f5ab999e8d3a5d53899aa9c',
    'media_user',
    '애드팝콘담당자',
    'active',
    (SELECT id FROM media_sources WHERE code = 'adpopcon'),
    datetime('now')
);

UPDATE users
SET media_id = (SELECT id FROM media_sources WHERE code = 'adpopcon'),
    updated_at = datetime('now')
WHERE email = 'manager@adpopcon.media' AND media_id IS NULL;

UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@adpopcon.media'),
    updated_at = datetime('now')
WHERE code = 'adpopcon';

-- 3) Blog Review 담당자
INSERT OR IGNORE INTO users (email, password_hash, role, name, status, media_id, email_verified_at)
VALUES (
    'manager@blog-review.media',
    '213a06db50f0ef551f7321b79da589fe:ec5e9572164cf316e2322369795479ffd68686b45f5ab999e8d3a5d53899aa9c',
    'media_user',
    '블로그리뷰담당자',
    'active',
    (SELECT id FROM media_sources WHERE code = 'blog_review'),
    datetime('now')
);

UPDATE users
SET media_id = (SELECT id FROM media_sources WHERE code = 'blog_review'),
    updated_at = datetime('now')
WHERE email = 'manager@blog-review.media' AND media_id IS NULL;

UPDATE media_sources
SET manager_user_id = (SELECT id FROM users WHERE email = 'manager@blog-review.media'),
    updated_at = datetime('now')
WHERE code = 'blog_review';

-- 4) 확인용 조회: 정상 연결된 media_user 목록
SELECT u.id, u.email, u.name, u.media_id, m.code AS media_code, m.manager_user_id
FROM users u
LEFT JOIN media_sources m ON u.media_id = m.id
WHERE u.role = 'media_user'
ORDER BY u.id;
