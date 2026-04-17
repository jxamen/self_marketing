-- ─── 레거시 boosting_shop 매체 마이그레이션 ───
-- reword.extend.php 의 *_postback 함수 + quiz/ajax.action.php payload 구조 기반
-- 기존 매체 코드 정리 + 신규 매체 추가

-- 기존 매체 코드 정비 (gravitylabs → gravity, adpop → adpopcon)
UPDATE media_sources SET code = 'gravity', adapter_type = 'PUSH',
    api_endpoint = 'https://prod-omega.moneywalk.money/boostingshop-postback'
    WHERE code = 'gravitylabs';

UPDATE media_sources SET code = 'adpopcon', adapter_type = 'PUSH',
    api_endpoint = 'https://apapi.adpopcorn.com/ap/v1/postback/thirdparty/jcurve'
    WHERE code = 'adpop';

-- ─── 신규 매체 삽입 ───

INSERT OR IGNORE INTO media_sources (code, name, adapter_type, api_endpoint, operation_mode, status)
VALUES
    ('mocation',     '모케이션',     'PUSH', 'https://api.mgadsgate.io/mocation/main/mocation_postback.php',                 'partner', 'inactive'),
    ('digitalnomad', '디지털노마드', 'PUSH', 'https://digitalnomad.kr/api/reward/postback.php',                              'partner', 'inactive'),
    ('comup',        '컴업',         'PUSH', 'https://companyofferwall.comup.io/jcurve',                                     'partner', 'inactive'),
    ('pomission',    '포미션',       'PUSH', 'https://api.pomission.com/api/v1/offerwall/participation/jcurve',              'partner', 'inactive'),
    ('mpang',        '엠팡',         'PUSH', 'https://bshop.snsfly.kr/ads/boostshop/',                                       'partner', 'inactive'),
    ('brothermaze',  '보면소득',     'PUSH', 'https://api.bomyeon.com/api/v1/gifts/offerwall/boosting-shop/earn',            'partner', 'inactive'),
    ('oh',           '오포인트',     'PUSH', 'https://w6.ohpoint.co.kr/charge/commit/boostings.do',                          'partner', 'inactive'),
    ('buzzvil',      '아바티(버즈빌)','PUSH','https://api-ex.rc.avatye.com/postback/naver',                                   'partner', 'inactive'),
    ('ycnetworks',   '영창(리워드포인트)','PUSH','https://ad_api.viewreply.kr/reward-point',                                  'partner', 'inactive'),
    ('ycnetworks_bonus','영창(보너스카드)','PUSH','https://ad_api.viewreply.kr/reward-card',                                  'partner', 'inactive');

-- ─── API Key / Secret 설정 ───
-- ycnetworks 는 X-API-KEY 헤더 사용
UPDATE media_sources SET api_key = 'REDACTED_ROTATED_KEY' WHERE code IN ('ycnetworks','ycnetworks_bonus');

-- mocation 은 pub_key 를 payload 에 포함 (static payload 로 처리)
-- 참고: pub_key = '67eca55a200a7'  — payload_fields 에서 static 값으로 등록

-- adpopcon 은 secret_key 를 HMAC 생성에 사용 — 별도 설정 필요 (Workers Secrets 권장)
-- UPDATE media_sources SET hmac_secret = '<ADPOPCON_SECRET>' WHERE code = 'adpopcon';
