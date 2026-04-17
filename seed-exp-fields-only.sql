-- 체험단 상품(product_id=11)에 필드 재삽입
DELETE FROM product_fields WHERE product_id=11;

INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, condition_json, sort_order, is_active) VALUES
  (11, 'type', 'SELECT', '체험단 타입', NULL, '방문/상품/구매 리뷰 중 선택', 1, '방문',
    '["방문","상품","구매 리뷰"]', NULL, 0, 1),
  (11, 'channel', 'SELECT', '플랫폼', NULL, '리뷰가 노출될 채널', 0, '',
    '["네이버 블로그","인스타 게시물","숏폼","스마트스토어"]', NULL, 1, 1),
  (11, 'description', 'TEXTAREA', '소개 글', '체험 내용/리뷰 조건/유의사항을 자세히 작성', NULL, 1, '', NULL, NULL, 2, 1),
  (11, 'offer_name', 'TEXT', '제공 서비스/상품명', '예: 프리미엄 세럼 30ml', NULL, 1, '', NULL, NULL, 3, 1),
  (11, 'offer_value', 'NUMBER', '제공 금액 (원)', '0', '세금계산서 발행 기준 금액', 0, '0', NULL, NULL, 4, 1),
  (11, 'reward_points', 'NUMBER', '체험 완료 시 추가 포인트', '0', '승인 시 리뷰어에게 지급', 0, '0', NULL, NULL, 5, 1),
  (11, 'start_date', 'DATE', '모집 시작일', NULL, NULL, 1, '', NULL, NULL, 6, 1),
  (11, 'end_date', 'DATE', '모집 종료일', NULL, NULL, 1, '', NULL, NULL, 7, 1),
  (11, 'visit_address', 'ADDRESS', '방문 주소', NULL, '리뷰어가 방문할 매장/공간 주소 (카카오맵)', 1, '',
    NULL, '{"field":"type","op":"eq","value":"방문"}', 8, 1),
  (11, 'product_url', 'URL', '상품 링크', 'https://smartstore.naver.com/...', NULL, 1, '',
    NULL, '{"field":"type","op":"in","value":["상품","구매 리뷰"]}', 9, 1),
  (11, 'purchase_option', 'TEXT', '구매 옵션', '예: 블랙 / XL', NULL, 0, '',
    NULL, '{"field":"type","op":"eq","value":"구매 리뷰"}', 10, 1),
  (11, 'purchase_quantity', 'NUMBER', '구매 수량', '1', NULL, 1, '1',
    NULL, '{"field":"type","op":"eq","value":"구매 리뷰"}', 11, 1),
  (11, 'purchase_amount', 'NUMBER', '구매 금액 (원)', '0', '리뷰어가 결제할 총 금액', 1, '0',
    NULL, '{"field":"type","op":"eq","value":"구매 리뷰"}', 12, 1),
  (11, 'intro_images', 'IMAGE', '소개 이미지', NULL, '체험 대상에게 보여줄 이미지 (최대 10장)', 0, '',
    NULL, NULL, 13, 1);

UPDATE product_fields SET validation_json = '{"maxFiles":10}' WHERE product_id=11 AND field_key='intro_images';
