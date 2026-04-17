-- 총판 은행 계좌 + 사업자등록증 필드 추가
ALTER TABLE distributors ADD COLUMN bank_name TEXT;
ALTER TABLE distributors ADD COLUMN bank_account TEXT;
ALTER TABLE distributors ADD COLUMN bank_holder TEXT;
ALTER TABLE distributors ADD COLUMN business_license_key TEXT;
