-- 미션 페이지 — 기본 템플릿 + 테마 시드
-- 템플릿은 "슬롯 스키마"만 정의한다. 실제 렌더링은 테마별 컴포넌트가 담당.

-- ─── 템플릿 1: QUIZ (퀴즈 정답 제출) ───
INSERT INTO mission_page_templates (code, mission_type, name, description, slot_schema_json, supported_themes_json, is_system, sort_order) VALUES
('QUIZ_BASIC', 'QUIZ', '퀴즈 정답 제출', '문제를 읽고 정답을 입력하는 미션',
 json('[
    {"key":"brandName","label":"브랜드/대상명","type":"TEXT","required":1,"placeholder":"예: 강남점"},
    {"key":"headline","label":"상단 헤드라인","type":"TEXT","required":1,"placeholder":"예: 아래 문제의 정답을 입력해주세요"},
    {"key":"instructionText","label":"안내 문구","type":"TEXTAREA","required":0,"placeholder":"참여 방법을 단계별로 안내"},
    {"key":"stepImages","label":"단계별 안내 이미지","type":"IMAGE_LIST","required":0},
    {"key":"externalUrl","label":"외부 이동 URL","type":"URL","required":0,"placeholder":"네이버 블로그/플레이스 등"},
    {"key":"externalButtonLabel","label":"외부 버튼 라벨","type":"TEXT","required":0,"placeholder":"예: 블로그 확인하러 가기"},
    {"key":"warningText","label":"주의사항","type":"TEXTAREA","required":0},
    {"key":"submitLabel","label":"제출 버튼 라벨","type":"TEXT","required":0,"placeholder":"적립하기"}
 ]'),
 json('["default","compact","card-stack"]'), 1, 10);

-- ─── 템플릿 2: CAPTURE_VERIFY (캡쳐 업로드 + 이미지 검증) ───
INSERT INTO mission_page_templates (code, mission_type, name, description, slot_schema_json, supported_themes_json, is_system, sort_order) VALUES
('CAPTURE_VERIFY_BASIC', 'CAPTURE_VERIFY', '캡쳐 업로드 인증', '특정 화면 캡쳐를 업로드해 OpenCV로 검증하는 미션',
 json('[
    {"key":"brandName","label":"브랜드/대상명","type":"TEXT","required":1,"placeholder":"예: ○○카페"},
    {"key":"headline","label":"상단 헤드라인","type":"TEXT","required":1,"placeholder":"예: 아래 단계를 따라 저장 후 캡쳐를 업로드 해주세요"},
    {"key":"instructionItems","label":"번호 매긴 안내 리스트","type":"STRING_LIST","required":0,"helpText":"각 항목이 번호로 표시됨"},
    {"key":"stepImages","label":"단계별 안내 이미지","type":"IMAGE_LIST","required":0},
    {"key":"copyKeyword","label":"검색어 복사값","type":"TEXT","required":0,"placeholder":"클립보드 복사 버튼 텍스트"},
    {"key":"deepLinkUrl","label":"딥링크 URL","type":"URL","required":0,"placeholder":"naversearchapp://..."},
    {"key":"deepLinkFallbackUrl","label":"딥링크 Fallback URL","type":"URL","required":0},
    {"key":"deepLinkLabel","label":"딥링크 버튼 라벨","type":"TEXT","required":0,"placeholder":"예: 네이버 앱으로 이동"},
    {"key":"captureTemplateId","label":"인증 템플릿 ID","type":"NUMBER","required":1,"helpText":"Rocky 서버의 기준 이미지 ID"},
    {"key":"captureMaxAttempts","label":"재시도 횟수","type":"NUMBER","required":0,"placeholder":"3"},
    {"key":"warningText","label":"주의사항","type":"TEXTAREA","required":0},
    {"key":"submitLabel","label":"제출 버튼 라벨","type":"TEXT","required":0,"placeholder":"적립하기"}
 ]'),
 json('["default","compact","card-stack"]'), 1, 20);

-- ─── 테마 (디자인 variant) ───
INSERT INTO mission_page_themes (code, name, description, supported_mission_types_json, config_json, is_system, sort_order) VALUES
('default', '기본 디자인',
 '화이트 배경, 카드형 블록, 순서대로 배치되는 기본 레이아웃',
 json('["QUIZ","CAPTURE_VERIFY"]'),
 json('{"primary":"#533afd","radius":"12px","background":"#ffffff","surface":"#f6f8fa","spacing":"comfortable","layoutVariant":"stacked","imageFit":"cover"}'),
 1, 10);

INSERT INTO mission_page_themes (code, name, description, supported_mission_types_json, config_json, is_system, sort_order) VALUES
('compact', '컴팩트',
 '여백 축소, 한 화면에 많은 정보 노출, 모바일 가로폭 최대 활용',
 json('["QUIZ","CAPTURE_VERIFY"]'),
 json('{"primary":"#061b31","radius":"6px","background":"#ffffff","surface":"#f0f2f5","spacing":"tight","layoutVariant":"stacked","imageFit":"contain"}'),
 1, 20);

INSERT INTO mission_page_themes (code, name, description, supported_mission_types_json, config_json, is_system, sort_order) VALUES
('card-stack', '카드 스택',
 '각 단계를 개별 카드로 쌓아 올린 레이아웃. 스텝 번호와 이미지가 강조됨',
 json('["QUIZ","CAPTURE_VERIFY"]'),
 json('{"primary":"#0ea5e9","radius":"16px","background":"#f4f6fa","surface":"#ffffff","spacing":"comfortable","layoutVariant":"card-stack","imageFit":"cover"}'),
 1, 30);
