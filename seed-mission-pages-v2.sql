-- v2 스킨(boosting_shop/quiz/skin/v2) 기반 미션 페이지 샘플 시더
-- ────────────────────────────────────────────────────────────────────
-- 전제: 0029_mission_pages.sql 적용 + seed-mission-pages.sql(기본 템플릿 2개 + 테마 3개) 적용 완료
-- 이 시더는:
--   1) QUIZ_BASIC 템플릿 슬롯 스키마를 v2 2단 구조로 확장
--   2) v2 스킨 7종을 샘플 미션 페이지(status='draft')로 등록
--
-- 이미지 경로: public/quiz-v2/{slug}/*.webp (boosting_shop 프로젝트에서 복사)
-- 로컬 접근 URL: /quiz-v2/{slug}/place_stepN.webp
-- 업로드 전환: 에디터에서 URL ↔ 업로드 토글 가능
-- ────────────────────────────────────────────────────────────────────

-- ─── QUIZ_BASIC 템플릿 슬롯 확장 ───
UPDATE mission_page_templates SET slot_schema_json = json('[
    {"key":"brandName","label":"브랜드/대상명","type":"TEXT","required":1,"placeholder":"예: 강남점","group":"기본 정보"},
    {"key":"headline","label":"상단 헤드라인","type":"TEXT","required":1,"placeholder":"예: 아래 키워드를 복사해 플레이스를 방문해주세요","group":"기본 정보"},
    {"key":"instructionsPart1","label":"1단계 안내 문구","type":"TEXTAREA","required":1,"placeholder":"1. [키워드 복사하기] 버튼을 클릭...","group":"안내 문구"},
    {"key":"copyButtonLabel","label":"키워드 복사 버튼 라벨","type":"TEXT","required":0,"placeholder":"키워드 복사하기","group":"안내 문구"},
    {"key":"instructionsPart2","label":"2단계 안내 문구","type":"TEXTAREA","required":0,"placeholder":"5. [리뷰] > [블로그 리뷰]...","group":"안내 문구"},
    {"key":"detailTitle","label":"상세 가이드 타이틀","type":"TEXT","required":0,"placeholder":"자세한 참여 방법","group":"상세 이미지"},
    {"key":"stepImages","label":"단계별 안내 이미지","type":"IMAGE_LIST","required":0,"group":"상세 이미지"},
    {"key":"startButtonLabel","label":"시작 버튼 라벨","type":"TEXT","required":0,"placeholder":"미션 시작하기","group":"시작 버튼"},
    {"key":"startButtonStyle","label":"시작 버튼 스타일","type":"SELECT","required":0,"options":[{"value":"outline","label":"외곽선"},{"value":"solid","label":"채움"}],"helpText":"기본: 외곽선","group":"시작 버튼"},
    {"key":"startButtonColor","label":"시작 버튼 색상","type":"COLOR","required":0,"helpText":"비우면 테마 기본색 사용","group":"시작 버튼"},
    {"key":"submitButtonLabel","label":"정답 입력 버튼 라벨","type":"TEXT","required":0,"placeholder":"정답 입력하기","group":"정답 입력 버튼"},
    {"key":"submitButtonStyle","label":"정답 입력 버튼 스타일","type":"SELECT","required":0,"options":[{"value":"solid","label":"채움"},{"value":"outline","label":"외곽선"}],"helpText":"기본: 채움","group":"정답 입력 버튼"},
    {"key":"submitButtonColor","label":"정답 입력 버튼 색상","type":"COLOR","required":0,"helpText":"비우면 테마 기본색 사용","group":"정답 입력 버튼"},
    {"key":"warningText","label":"주의사항","type":"TEXTAREA","required":0,"group":"주의사항"}
]') WHERE code = 'QUIZ_BASIC';

-- ─── 샘플 페이지 1: place_blog_review (5 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[플레이스] 블로그 리뷰 - 주변 정류장 (5 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 방문해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]\n※ 해당 플레이스가 없는 경우 [아래 펼쳐서 더보기 클릭 후 확인]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [리뷰] > [블로그 리뷰] > [첫번째 리뷰] 클릭\n6. 글에서 [플레이스 지도] 클릭\n7. 지도 > 주변 정류장 탭 이동\n8. 상단 URL 복사 후 정답 제출\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/place_blog_bus/place_step1.webp",
        "/quiz-v2/place_blog_bus/place_step2.webp",
        "/quiz-v2/place_blog_bus/place_step3.webp",
        "/quiz-v2/place_blog_bus/place_step4.webp",
        "/quiz-v2/place_blog_bus/place_step5.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"정답 입력하기"
}'), 'draft');

-- ─── 샘플 페이지 2: place_blog_share (7 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[플레이스] 블로그 공유 - 주차장 (7 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 방문해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]\n※ 해당 플레이스가 없는 경우 [아래 펼쳐서 더보기 클릭 후 확인]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [플레이스] -> [공유] -> [블로그] 클릭\n6. 블로그 공유 열리면 [우측 상단] [확인] 클릭\n7. 방금 작성한 블로그 글 클릭\n8. [{product_name}] 게시물 클릭 후 [플레이스 지도] 찾아서 클릭\n9. [지도] 탭 이동 하단 [길찾기] 클릭\n10. 하단 [자동차 모양] 클릭 후 안내시작 버튼 클릭\n11. 화면우측 [P] 버튼을 클릭\n12. 주차장 정보문구 하단에 [목적지 중심], [거리순] 설정\n13. 주차장 이름 제출\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/place_blog_share/place_step1.webp",
        "/quiz-v2/place_blog_share/place_step2.webp",
        "/quiz-v2/place_blog_share/place_step3.webp",
        "/quiz-v2/place_blog_share/place_step4.webp",
        "/quiz-v2/place_blog_share/place_step5.webp",
        "/quiz-v2/place_blog_share/place_step6.webp",
        "/quiz-v2/place_blog_share/place_step7.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"정답 입력하기"
}'), 'draft');

-- ─── 샘플 페이지 3: place_find_road (7 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[플레이스] 길찾기 - 주차장 (7 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 방문해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [리뷰] > [블로그 리뷰] > [첫번째 리뷰] 클릭\n6. 글에서 [플레이스 지도] 클릭\n7. [지도] 탭 이동 하단 [길찾기] 클릭\n8. 하단 [자동차 모양] 클릭 후 안내시작 버튼 클릭\n9. 화면우측 [P] 버튼을 클릭\n10. 주차장 정보문구 하단에 [목적지 중심], [거리순] 설정\n11. 주차장 이름 제출\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/place_find_road/place_step1.webp",
        "/quiz-v2/place_find_road/place_step2.webp",
        "/quiz-v2/place_find_road/place_step3.webp",
        "/quiz-v2/place_find_road/place_step4.webp",
        "/quiz-v2/place_find_road/place_step5.webp",
        "/quiz-v2/place_find_road/place_step6.webp",
        "/quiz-v2/place_find_road/place_step7.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"정답 입력하기"
}'), 'draft');

-- ─── 샘플 페이지 4: place_quick_path_distance (5 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[플레이스] 빠른 경로 - 도보 걸음수 (5 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 방문해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [리뷰] > [블로그 리뷰] > [첫번째 리뷰] 클릭\n6. 글에서 [플레이스 지도] 클릭\n7. 방문 후 플레이스의 [도로명 주소] 복사\n8. [주변]탭 > [명소]의 첫번째 플레이스 방문\n9. 해당 첫번째 명소에서 [길찾기] 클릭\n10. 출발지에 복사한 플레이스 도로명 주소를 입력 후 검색\n11. [도보]를 클릭하고 [가장 빠른 걸음수] 확인\n12. [따라가기] 클릭 후 정답 입력\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/place_quick_path_distance/place_step1.webp",
        "/quiz-v2/place_quick_path_distance/place_step2.webp",
        "/quiz-v2/place_quick_path_distance/place_step3.webp",
        "/quiz-v2/place_quick_path_distance/place_step4.webp",
        "/quiz-v2/place_quick_path_distance/place_step5.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"정답 입력하기"
}'), 'draft');

-- ─── 샘플 페이지 5: save_blog_review (9 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[저장] 블로그 리뷰 - 캡쳐 (9 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 저장해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [리뷰] > [블로그 리뷰] > [첫번째 리뷰] 클릭\n6. 글에서 [플레이스 지도] 클릭\n7. [저장] -> [새 리스트 만들기] 버튼 클릭\n8. 방금 저장한 [저장] 리스트 [맛집] 클릭\n9. [맛집] 리스트에서 방금 저장된 [{product_name}] 플레이스 방문\n10. [지도] 탭 이동 하단 [길찾기] 클릭\n11. 하단 [자동차(모양) 안내] 클릭\n12. 우측 파란색 별이 보이도록 캡쳐 (※ 파란색 별이 안보이면 클릭 후 캡쳐)\n13. 안내시작 버튼 클릭\n14. 캡쳐 한 사진 업로드\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/save_find_road/save_step1.webp",
        "/quiz-v2/save_find_road/save_step2.webp",
        "/quiz-v2/save_find_road/save_step3.webp",
        "/quiz-v2/save_find_road/save_step4.webp",
        "/quiz-v2/save_find_road/save_step5.webp",
        "/quiz-v2/save_find_road/save_step6.webp",
        "/quiz-v2/save_find_road/save_step7.webp",
        "/quiz-v2/save_find_road/save_step8.webp",
        "/quiz-v2/save_find_road/save_step9.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"캡쳐 업로드"
}'), 'draft');

-- ─── 샘플 페이지 6: save_blog_share (7 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[저장] 블로그 공유 - 캡쳐 (7 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 저장해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [플레이스] -> [공유] -> [블로그] 클릭\n6. 블로그 공유 열리면 [우측 상단] [확인] 클릭\n7. 방금 작성한 블로그 글 클릭\n8. [저장] -> [새 리스트 만들기] 버튼 클릭\n9. 방금 저장한 [저장] 리스트 [맛집] 클릭\n10. [맛집] 리스트에서 방금 저장된 [{product_name}] 플레이스 방문\n11. [지도] 탭 이동 하단 [길찾기] 클릭\n12. 하단 [자동차(모양) 안내] 클릭\n13. 우측 파란색 별이 보이도록 캡쳐 (※ 파란색 별이 안보이면 클릭 후 캡쳐)\n14. 안내시작 버튼 클릭\n15. 캡쳐 한 사진 업로드\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/place_blog_share/place_step1.webp",
        "/quiz-v2/place_blog_share/place_step2.webp",
        "/quiz-v2/place_blog_share/place_step3.webp",
        "/quiz-v2/save_find_road/save_step4.webp",
        "/quiz-v2/save_find_road/save_step5.webp",
        "/quiz-v2/save_find_road/save_step6.webp",
        "/quiz-v2/save_find_road/save_step7.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"캡쳐 업로드"
}'), 'draft');

-- ─── 샘플 페이지 7: save_find_road (8 steps) ───
INSERT INTO mission_pages (product_id, template_code, theme_code, mission_type, title, slots_json, status)
VALUES (NULL, 'QUIZ_BASIC', 'default', 'QUIZ', '[저장] 길찾기 - 캡쳐 (8 steps)',
json('{
    "brandName":"샘플 브랜드",
    "headline":"아래 키워드를 복사해 플레이스를 저장해주세요",
    "instructionsPart1":"1. [키워드 복사하기] 버튼을 클릭\n2. [미션 시작하기] 버튼 클릭\n3. 복사된 키워드를 검색 창에 붙여 넣고 검색\n4. 플레이스 방문 [{product_name}]",
    "copyButtonLabel":"키워드 복사하기",
    "instructionsPart2":"5. [리뷰] > [블로그 리뷰] > [첫번째 리뷰] 클릭\n6. 글에서 [플레이스 지도] 클릭\n7. [저장] -> [새 리스트 만들기] 버튼 클릭\n8. 방금 저장한 [저장] 리스트 [맛집] 클릭\n9. [맛집] 리스트에서 방금 저장된 [{product_name}] 플레이스 방문\n10. [지도] 탭 이동 하단 [길찾기] 클릭\n11. 하단 [자동차(모양) 안내] 클릭\n12. 우측 파란색 별이 보이도록 캡쳐 (※ 파란색 별이 안보이면 클릭 후 캡쳐)\n13. 안내시작 버튼 클릭\n14. 캡쳐 한 사진 업로드\n※ 플레이스에 10초 이상 체류하지 않으면 적립이 되지 않습니다.",
    "detailTitle":"자세한 참여 방법",
    "stepImages":[
        "/quiz-v2/save_find_road/save_step1.webp",
        "/quiz-v2/save_find_road/save_step2.webp",
        "/quiz-v2/save_find_road/save_step3.webp",
        "/quiz-v2/save_find_road/save_step4.webp",
        "/quiz-v2/save_find_road/save_step5.webp",
        "/quiz-v2/save_find_road/save_step6.webp",
        "/quiz-v2/save_find_road/save_step7.webp",
        "/quiz-v2/save_find_road/save_step8.webp"
    ],
    "startButtonLabel":"미션 시작하기",
    "submitButtonLabel":"캡쳐 업로드"
}'), 'draft');
