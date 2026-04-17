-- 체험단 상품에 "소개 이미지" 필드 추가 (다중 이미지)
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, validation_json, condition_json, sort_order, is_active)
SELECT id, 'intro_images', 'IMAGE', '소개 이미지', NULL, '체험 대상에게 보여줄 이미지 (최대 10장)', 0, '',
    NULL, '{"maxFiles":10}', NULL, 13, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';
