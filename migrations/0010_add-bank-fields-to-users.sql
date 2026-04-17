-- 클라이언트 사업자/은행 계좌 필드 추가
ALTER TABLE users ADD COLUMN business_number TEXT;
ALTER TABLE users ADD COLUMN bank_name TEXT;
ALTER TABLE users ADD COLUMN bank_account TEXT;
ALTER TABLE users ADD COLUMN bank_holder TEXT;
