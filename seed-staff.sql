-- 기존 직원 phone + last_login_at 보완
UPDATE users SET phone = '010-8000-0001', last_login_at = '2026-04-12T09:00:00' WHERE id = 1;
UPDATE users SET phone = '010-8000-0002', last_login_at = '2026-04-11T17:30:00' WHERE id = 2;
UPDATE users SET phone = '010-8000-0003', last_login_at = '2026-04-10T13:45:00' WHERE id = 3;
UPDATE users SET phone = '010-8000-0004', last_login_at = '2026-04-12T11:15:00' WHERE id = 4;
UPDATE users SET phone = '010-8000-0005', last_login_at = '2026-04-09T16:00:00' WHERE id = 5;
