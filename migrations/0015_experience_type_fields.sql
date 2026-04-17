-- 타입별 추가 필드
ALTER TABLE experience_campaigns ADD COLUMN visit_address TEXT;
ALTER TABLE experience_campaigns ADD COLUMN purchase_option TEXT;
ALTER TABLE experience_campaigns ADD COLUMN purchase_quantity INTEGER;
ALTER TABLE experience_campaigns ADD COLUMN purchase_amount INTEGER;
