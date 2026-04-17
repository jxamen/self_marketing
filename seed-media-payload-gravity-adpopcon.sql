-- ─── gravity, adpopcon 의 연결 상품(1~4) 페이로드 필드 ───
-- 기존 값 정리 후 재삽입
DELETE FROM media_payload_fields WHERE media_id IN (
    SELECT id FROM media_sources WHERE code IN ('gravity', 'adpopcon')
);

-- ─── gravity × product 1~4 ───
-- payload={tid}&campaignCode={code}&uk={adid}&campaignId={campaign_no}&transactionId={trans_key}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='gravity'), p.id, 'payload',       '참여 ID',    'TEXT', 1, 'computed', 'participation_id', 0 FROM products p WHERE p.id IN (1,2,3,4)
UNION ALL SELECT (SELECT id FROM media_sources WHERE code='gravity'), p.id, 'campaignCode', '캠페인코드', 'TEXT', 1, 'computed', 'campaign_id',      1 FROM products p WHERE p.id IN (1,2,3,4)
UNION ALL SELECT (SELECT id FROM media_sources WHERE code='gravity'), p.id, 'uk',           '유저키',     'TEXT', 1, 'computed', 'user_id',          2 FROM products p WHERE p.id IN (1,2,3,4)
UNION ALL SELECT (SELECT id FROM media_sources WHERE code='gravity'), p.id, 'campaignId',   '캠페인번호', 'TEXT', 1, 'computed', 'campaign_id',      3 FROM products p WHERE p.id IN (1,2,3,4)
UNION ALL SELECT (SELECT id FROM media_sources WHERE code='gravity'), p.id, 'transactionId','트랜잭션',   'TEXT', 1, 'computed', 'order_id',         4 FROM products p WHERE p.id IN (1,2,3,4);

-- ─── adpopcon × product 1~4 ───
-- {ukey, ctype(static=상품별), mkey, title(static=상품명), transkey, status(static=Y), etcvalue, hmac}
-- ctype / title 은 상품마다 고정값이므로 static_value 로 상품 정보 주입

-- ukey
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'ukey', '유저키', 'TEXT', 1, 'computed', 'user_id', 0 FROM products p WHERE p.id IN (1,2,3,4);

-- ctype (상품별 sub_type_code 를 static 으로)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, static_value, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'ctype', '캠페인유형', 'TEXT', 1, 'static', p.sub_type_code, 1 FROM products p WHERE p.id IN (1,2,3,4);

-- mkey (캠페인 번호)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'mkey', '캠페인키', 'TEXT', 1, 'computed', 'campaign_id', 2 FROM products p WHERE p.id IN (1,2,3,4);

-- title (상품명 static)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, static_value, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'title', '제목', 'TEXT', 0, 'static', p.title, 3 FROM products p WHERE p.id IN (1,2,3,4);

-- transkey
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'transkey', '트랜잭션', 'TEXT', 1, 'computed', 'order_id', 4 FROM products p WHERE p.id IN (1,2,3,4);

-- status (Y 고정)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, static_value, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'status', '상태', 'TEXT', 1, 'static', 'Y', 5 FROM products p WHERE p.id IN (1,2,3,4);

-- etcvalue (participation_id)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'etcvalue', '기타값', 'TEXT', 0, 'computed', 'participation_id', 6 FROM products p WHERE p.id IN (1,2,3,4);

-- hmac (SHA256 서명)
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, computed_key, sort_order)
SELECT (SELECT id FROM media_sources WHERE code='adpopcon'), p.id, 'hmac', 'HMAC', 'TEXT', 1, 'computed', 'hmac_sig', 7 FROM products p WHERE p.id IN (1,2,3,4);
