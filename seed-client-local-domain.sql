-- client.local 도메인 전용 총판 + 클라이언트 계정 시드
-- 용도: 로컬 개발에서 클라이언트(광고주) 포탈 테스트 거점
-- 실행: npx wrangler d1 execute DB --local --file=seed-client-local-domain.sql

-- 1) 로컬 테스트 전용 총판 ("client.local" 도메인)
INSERT OR IGNORE INTO distributors (name, domain, status, contact_name, contact_email)
VALUES (
    '로컬테스트',
    'client.local:3001',
    'active',
    '로컬테스트담당자',
    'admin@client.local'
);

-- 2) 해당 총판에 ds_admin 계정 (비밀번호: test1234)
INSERT OR IGNORE INTO users (email, password_hash, role, name, status, distributor_id, email_verified_at)
VALUES (
    'dsadmin@client.local',
    '213a06db50f0ef551f7321b79da589fe:ec5e9572164cf316e2322369795479ffd68686b45f5ab999e8d3a5d53899aa9c',
    'ds_admin',
    '로컬총판관리자',
    'active',
    (SELECT id FROM distributors WHERE domain = 'client.local:3001'),
    datetime('now')
);

-- 3) 해당 총판에 client 계정 (광고주, 비밀번호: test1234)
INSERT OR IGNORE INTO users (email, password_hash, role, name, status, distributor_id, email_verified_at)
VALUES (
    'client@client.local',
    '213a06db50f0ef551f7321b79da589fe:ec5e9572164cf316e2322369795479ffd68686b45f5ab999e8d3a5d53899aa9c',
    'client',
    '로컬클라이언트',
    'active',
    (SELECT id FROM distributors WHERE domain = 'client.local:3001'),
    datetime('now')
);

-- 4) 확인
SELECT d.id AS distributor_id, d.name, d.domain, d.status,
       u.id AS user_id, u.email, u.role
FROM distributors d
LEFT JOIN users u ON u.distributor_id = d.id
WHERE d.domain = 'client.local:3001'
ORDER BY u.id;
