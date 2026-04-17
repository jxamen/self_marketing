-- 체험단 미션 옵션 (아이콘 뱃지)
-- JSON 배열 문자열로 저장: ["banner","keyword","map","text_1000","image_15","video","link","no_ai"]
ALTER TABLE products ADD COLUMN mission_options_json TEXT;
