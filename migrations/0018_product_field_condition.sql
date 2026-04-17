-- product_fields.condition_json: 조건부 노출 규칙 (JSON)
-- 예: {"field":"type","op":"eq","value":"VISIT"}
ALTER TABLE product_fields ADD COLUMN condition_json TEXT;
