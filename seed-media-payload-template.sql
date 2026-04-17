-- ─── 매체별 포스트백 페이로드 필드 템플릿 ───
-- 주의: media_payload_fields 는 (media_id, product_id) 조합 단위.
-- 아래 INSERT 문들은 <PRODUCT_ID> 를 실제 상품 ID 로 치환 후 실행하세요.
-- 각 매체가 취급하는 상품(플레이스, 퀴즈, 저장 등)을 먼저 등록한 뒤 매핑.
--
-- 필드 의미:
-- - payload/tid              → 주문(참여) 고유 ID       (computed: participation_id 또는 from_product_field)
-- - campaignCode             → 캠페인 코드             (from_product_field: campaign_code)
-- - uk / customerCode / adid → 매체에서 전달한 유저 식별자 (from_product_field: adid)
-- - campaignId / campaignID  → 캠페인 번호             (from_product_field: campaign_no)
-- - transactionId / transkey → 트랜잭션 키             (computed: now_unix 또는 전달받은 값)
-- - title                    → 캠페인 제목             (from_product_field: title)
-- - price                    → 단가                    (computed: unit_price)
-- - status                   → 고정값                   (static: Y)

-- ─── gravity ───
-- payload={tid}&campaignCode={code}&uk={adid}&campaignId={campaign_no}&transactionId={trans_key}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',         0 FROM media_sources WHERE code='gravity'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='gravity'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',        2 FROM media_sources WHERE code='gravity'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignId',  '캠페인번호','TEXT',1,'from_product_field','campaign_no',  3 FROM media_sources WHERE code='gravity'
UNION ALL SELECT id, <PRODUCT_ID>, 'transactionId','트랜잭션','TEXT',1,'from_product_field','trans_key',    4 FROM media_sources WHERE code='gravity';

-- ─── digitalnomad ───
-- payload={tid}&campaignCode={code}&uk={adid}&campaignID={order_no}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='digitalnomad'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='digitalnomad'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='digitalnomad'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignID',  '주문번호', 'TEXT', 1, 'computed',           NULL,           3 FROM media_sources WHERE code='digitalnomad';

-- ─── pomission ───
-- payload={tid}&campaignCode={code}&uk={adid}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='pomission'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='pomission'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='pomission';

-- ─── comup ───
-- payload={tid}&campaignCode={code}&uk={adid}&campaignId={campaign_no}&title={title}&price={price}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT',  1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='comup'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='comup'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='comup'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignId',  '캠페인번호','TEXT',1,'from_product_field','campaign_no',  3 FROM media_sources WHERE code='comup'
UNION ALL SELECT id, <PRODUCT_ID>, 'title',       '제목',     'TEXT', 0, 'from_product_field', 'title',        4 FROM media_sources WHERE code='comup'
UNION ALL SELECT id, <PRODUCT_ID>, 'price',       '단가',     'NUMBER',0,'computed',           NULL,           5 FROM media_sources WHERE code='comup';

-- ─── mpang ───
-- payload={tid}&campaignCode={code}&uk={adid}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='mpang'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='mpang'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='mpang';

-- ─── brothermaze ───
-- payload={tid}&campaignCode={code}&uk={adid}&campaignId={campaign_no}&transactionId={trans_key}&title={title}&price={price}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignId',  '캠페인번호','TEXT',1,'from_product_field','campaign_no',  3 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'transactionId','트랜잭션','TEXT',1,'from_product_field','trans_key',    4 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'title',       '제목',     'TEXT', 0, 'from_product_field', 'title',        5 FROM media_sources WHERE code='brothermaze'
UNION ALL SELECT id, <PRODUCT_ID>, 'price',       '단가',     'NUMBER',0,'computed',           NULL,           6 FROM media_sources WHERE code='brothermaze';

-- ─── buzzvil (아바티) ───
-- payload={tid}&campaignCode={code}&uk={adid}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'payload',      '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='buzzvil'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaignCode','캠페인코드','TEXT',1,'from_product_field','campaign_code',1 FROM media_sources WHERE code='buzzvil'
UNION ALL SELECT id, <PRODUCT_ID>, 'uk',          '유저키',   'TEXT', 1, 'from_product_field', 'adid',         2 FROM media_sources WHERE code='buzzvil';

-- ─── oh (오포인트) ───
-- ohvalue={tid}&adId={adid}&ads_type={campaign_code}&eId={order_no}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'ohvalue', '참여 ID',   'TEXT', 1, 'from_product_field', 'tid',          0 FROM media_sources WHERE code='oh'
UNION ALL SELECT id, <PRODUCT_ID>, 'adId',    '유저키',   'TEXT', 1, 'from_product_field', 'adid',         1 FROM media_sources WHERE code='oh'
UNION ALL SELECT id, <PRODUCT_ID>, 'ads_type','광고유형', 'TEXT', 1, 'from_product_field', 'campaign_code',2 FROM media_sources WHERE code='oh'
UNION ALL SELECT id, <PRODUCT_ID>, 'eId',     '주문번호', 'TEXT', 1, 'computed',           NULL,           3 FROM media_sources WHERE code='oh';

-- ─── ycnetworks (영창) ───
-- mobile={UA}&customerCode={adid}&transactionCode={tid}&type={type}&apiType={apiType}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, sort_order)
SELECT id, <PRODUCT_ID>, 'mobile',         '모바일 UA', 'TEXT', 1, 'computed',           NULL,          0 FROM media_sources WHERE code='ycnetworks'
UNION ALL SELECT id, <PRODUCT_ID>, 'customerCode',    '유저키',   'TEXT', 1, 'from_product_field', 'adid',        1 FROM media_sources WHERE code='ycnetworks'
UNION ALL SELECT id, <PRODUCT_ID>, 'transactionCode', '참여 ID',  'TEXT', 1, 'from_product_field', 'tid',         2 FROM media_sources WHERE code='ycnetworks'
UNION ALL SELECT id, <PRODUCT_ID>, 'type',            '유형',     'TEXT', 0, 'from_product_field', 'type',        3 FROM media_sources WHERE code='ycnetworks'
UNION ALL SELECT id, <PRODUCT_ID>, 'apiType',         'API유형',  'TEXT', 0, 'from_product_field', 'api_type',    4 FROM media_sources WHERE code='ycnetworks';

-- ─── adpopcon (애드팝콘) ───
-- {ukey, ctype, mkey, title, transkey, status, etcvalue, hmac}
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, computed_key, static_value, sort_order)
SELECT id, <PRODUCT_ID>, 'ukey',     '유저키',    'TEXT', 1, 'from_product_field', 'adid',         NULL,          NULL, 0 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'ctype',    '캠페인유형','TEXT',1,'from_product_field','ctype',        NULL,          NULL, 1 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'mkey',     '캠페인키', 'TEXT', 1, 'from_product_field', 'campaign_no', NULL,          NULL, 2 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'title',    '제목',    'TEXT', 0, 'from_product_field', 'title',       NULL,          NULL, 3 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'transkey', '트랜잭션','TEXT', 1, 'from_product_field', 'trans_key',   NULL,          NULL, 4 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'status',   '상태',    'TEXT', 1, 'static',             NULL,          NULL,          'Y',  5 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'etcvalue', '기타값',  'TEXT', 0, 'from_product_field', 'tid',         NULL,          NULL, 6 FROM media_sources WHERE code='adpopcon'
UNION ALL SELECT id, <PRODUCT_ID>, 'hmac',     'HMAC',   'TEXT', 1, 'computed',           NULL,          'hmac_sig',    NULL, 7 FROM media_sources WHERE code='adpopcon';

-- ─── mocation ───
-- pub_key(static) + user_id, adid, campaign_type, campaign_code, transaction_id
INSERT INTO media_payload_fields (media_id, product_id, field_key, label, field_type, is_required, value_source, product_field_key, static_value, sort_order)
SELECT id, <PRODUCT_ID>, 'pub_key',       'Pub Key',   'TEXT', 1, 'static',             NULL,           '67eca55a200a7', 0 FROM media_sources WHERE code='mocation'
UNION ALL SELECT id, <PRODUCT_ID>, 'user_id',        '유저ID',    'TEXT', 1, 'from_product_field', 'user_id',       NULL,            1 FROM media_sources WHERE code='mocation'
UNION ALL SELECT id, <PRODUCT_ID>, 'adid',           'ADID',      'TEXT', 1, 'from_product_field', 'adid',          NULL,            2 FROM media_sources WHERE code='mocation'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaign_type',  '캠페인유형','TEXT', 1, 'from_product_field', 'campaign_type', NULL,            3 FROM media_sources WHERE code='mocation'
UNION ALL SELECT id, <PRODUCT_ID>, 'campaign_code',  '캠페인코드','TEXT', 1, 'from_product_field', 'campaign_code', NULL,            4 FROM media_sources WHERE code='mocation'
UNION ALL SELECT id, <PRODUCT_ID>, 'transaction_id', '트랜잭션',  'TEXT', 1, 'from_product_field', 'trans_key',     NULL,            5 FROM media_sources WHERE code='mocation';
