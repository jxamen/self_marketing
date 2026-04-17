-- ═══════════════════════════════════════════════
-- 체험단 상품 (무료 — base_cost=0, min_price=0)
-- 조건부 동적 필드로 기존 체험단 등록 UX 재현
-- ═══════════════════════════════════════════════

INSERT INTO products (product_type, sub_type_code, title, description, base_cost, min_price, min_quantity, max_quantity, min_days, default_fulfillment, is_active)
VALUES ('EXPERIENCE', NULL, '체험단 모집', '체험단을 모집합니다. 방문 / 상품 제공 / 구매 리뷰 중 선택할 수 있습니다.', 0, 0, 1, 500, 1, 100, 1);

-- 방금 삽입한 상품 id 조회용 (SQLite의 last_insert_rowid 사용 불가 — 서브쿼리로)

-- 1. 타입 (SELECT)  — 이후 조건부의 기준 필드
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'type', 'SELECT', '체험단 타입', NULL, '방문/상품/구매 리뷰 중 선택', 1, 'VISIT',
    '[{"value":"VISIT","label":"방문"},{"value":"PRODUCT","label":"상품 제공"},{"value":"PURCHASE_REVIEW","label":"구매 리뷰"}]',
    NULL, 0, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 2. 플랫폼
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'channel', 'SELECT', '플랫폼', NULL, '리뷰가 노출될 채널', 0, '',
    '[{"value":"naver_blog","label":"네이버 블로그"},{"value":"instagram","label":"인스타 게시물"},{"value":"shorts","label":"숏폼"},{"value":"smartstore","label":"스마트스토어"}]',
    NULL, 1, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 3. 소개 글
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'description', 'TEXTAREA', '소개 글', '체험 내용/리뷰 조건/유의사항을 자세히 작성', NULL, 1, '',
    NULL, NULL, 2, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 4. 제공 서비스/상품명
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'offer_name', 'TEXT', '제공 서비스/상품명', '예: 프리미엄 세럼 30ml', NULL, 1, '',
    NULL, NULL, 3, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 5. 제공 금액
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'offer_value', 'NUMBER', '제공 금액 (원)', '0', '세금계산서 발행 기준 금액', 0, '0',
    NULL, NULL, 4, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 6. 추가 포인트
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'reward_points', 'NUMBER', '체험 완료 시 추가 포인트', '0', '승인 시 리뷰어에게 지급', 0, '0',
    NULL, NULL, 5, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 7. 모집 시작일
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'start_date', 'DATE', '모집 시작일', NULL, NULL, 1, '',
    NULL, NULL, 6, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 8. 모집 종료일
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'end_date', 'DATE', '모집 종료일', NULL, NULL, 1, '',
    NULL, NULL, 7, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 9. [조건부] 방문 주소 — type=VISIT 일 때만
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'visit_address', 'ADDRESS', '방문 주소', NULL, '리뷰어가 방문할 매장/공간 주소 (카카오맵)', 1, '',
    NULL, '{"field":"type","op":"eq","value":"VISIT"}', 8, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 10. [조건부] 상품 링크 — type in PRODUCT, PURCHASE_REVIEW
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'product_url', 'URL', '상품 링크', 'https://smartstore.naver.com/...', NULL, 1, '',
    NULL, '{"field":"type","op":"in","value":["PRODUCT","PURCHASE_REVIEW"]}', 9, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 11. [조건부] 구매 옵션 — type=PURCHASE_REVIEW
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'purchase_option', 'TEXT', '구매 옵션', '예: 블랙 / XL', NULL, 0, '',
    NULL, '{"field":"type","op":"eq","value":"PURCHASE_REVIEW"}', 10, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 12. [조건부] 구매 수량 — type=PURCHASE_REVIEW
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'purchase_quantity', 'NUMBER', '구매 수량', '1', NULL, 1, '1',
    NULL, '{"field":"type","op":"eq","value":"PURCHASE_REVIEW"}', 11, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';

-- 13. [조건부] 구매 금액 — type=PURCHASE_REVIEW
INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active)
SELECT id, 'purchase_amount', 'NUMBER', '구매 금액 (원)', '0', '리뷰어가 결제할 총 금액', 1, '0',
    NULL, '{"field":"type","op":"eq","value":"PURCHASE_REVIEW"}', 12, 1
FROM products WHERE title='체험단 모집' AND product_type='EXPERIENCE';
