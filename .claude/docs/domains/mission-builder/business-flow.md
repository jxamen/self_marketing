# Mission Builder 비즈니스 플로우

> **최종 업데이트**: 2026-04-16

## 0. 2026-04-16 — 페이지별 시작 방식 + Fallback 오버라이드

### 저장 위치 이전 (상품 → 미션 페이지)

이전엔 `products.start_method_ratios` 에 저장했으나 **미션 페이지 단위**로 옮겼다.

- **테이블**: `mission_pages.start_method_ratios` (JSON)
- **스키마**: `[{methodCode, weight, fallbackUrl?}]`
- **1:1 매핑**: 미션 페이지 ↔ 상품. 같은 상품이라도 페이지별로 다른 시작 방식 가능.
- **fallbackUrl 생략 시**: 카탈로그(`mission_entry_methods.fallback_url_template`) 기본값 사용

### 왜 이전했나

같은 상품이라도 페이지별로 시작 방식 다변화 필요. 예:
- 네이버 쇼핑 페이지 A → 통합검색 + 쇼핑검색 병행
- 플레이스 페이지 B → 통합검색만

상품 레벨 저장은 이런 요구를 수용 못 함.

### 편집 UI

- **위치**: `MissionPageEditor` 탭 "미션 시작 방식" (content / start-methods 2-탭 구조)
- **저장 API**: `PATCH /api/v1/hq/mission-pages/:id` body 에 `startMethodRatios` 필드 포함
- **상품 편집 페이지에서는 제거**됨 (과거 `StartMethodRatiosSection` 탭 철거)
- **카탈로그 자체 관리**: `/mission-entry-methods` 독립 페이지 유지

### 런타임 렌더

`MissionPageRenderer` → `pickEntryMethod(ratios, methods)` 가중치 랜덤 선택:
1. ratios 에 값 있으면 → 그 안에서만 weighted random, `fallbackUrl` 있으면 override 사용
2. 없으면 카탈로그 `defaultWeight` 로 fallback
3. 그것도 없으면 첫 활성 method

---


## 1. 페이지 생성 플로우

```
HQ 운영자                     시스템                        KV Cache
──────────                     ──────                        ────────
1. 템플릿 선택
   (또는 빈 페이지)
        │
2. 블록 편집 (드래그 앤 드롭)
   - 블록 추가/삭제/순서 변경
   - 블록 속성 설정
   - 로직 바인딩
        │
3. 프리뷰 ──────────────────→ 임시 렌더링
                                (draft 상태)
        │
4. 저장 ────────────────────→ 5. 버전 스냅샷 생성
                                  - 블록 트리 JSON 직렬화
                                  - version_number++
                                  - mission_page_versions INSERT
                                  │
6. 퍼블리시 ───────────────→ 7. 퍼블리시 처리
                                  - published_version 갱신
                                  - status: published ───────→ 8. KV 캐시 갱신
                                                                  key: page:{id}
                                                                  value: block tree
                                                                  + logic bindings
```

### 페이지 상태 머신

```
┌─────────┐
│  draft  │
└────┬────┘
     │ publish
     ▼
┌───────────┐
│ published │
└─────┬─────┘
      │ edit (new draft)
      ▼
┌───────────┐
│  draft    │ ← 새 변경사항
└─────┬─────┘
      │ publish
      ▼
┌───────────┐
│ published │ ← 새 버전
└─────┬─────┘
      │ archive
      ▼
┌──────────┐
│ archived │
└──────────┘
```

## 2. 블록 렌더링 플로우 (앱/웹 요청)

```
App/Web Client              Cloudflare Worker              KV           D1
──────────────              ─────────────────              ──           ──
1. 페이지 요청
   GET /page/{id}
        │
        ▼
                    2. KV 캐시 조회 ──────────→ 3. cache hit?
                                                   │
                                              ┌────┴────┐
                                              ▼         ▼
                                            HIT       MISS
                                              │         │
                                              │         ▼
                                              │    4. D1 조회 ──→ 5. 블록 트리
                                              │         │            + 로직 바인딩
                                              │         │            조합
                                              │         ▼
                                              │    6. KV 캐시 저장
                                              │         │
                                              ▼         ▼
                    7. 응답 반환 ←─────────── block tree + logic bindings
        │
        ▼
8. 블록 순서대로 렌더링
   - 각 블록 타입별 UI 컴포넌트
   - 바인딩된 로직의 client-side 코드 로드
   - 사용자 인터랙션 수집 시작
```

### 응답 구조 예시

```json
{
  "page_id": "01HXK...",
  "version": 3,
  "blocks": [
    {
      "id": "blk_01",
      "type": "STEP_CARD",
      "order": 1,
      "config": { "title": "Step 1", "description": "..." },
      "logics": []
    },
    {
      "id": "blk_02",
      "type": "KEYWORD_HINT",
      "order": 2,
      "config": { "keyword": "맛집", "hint_text": "..." },
      "logics": [
        { "type": "SEARCH_AND_CLICK", "params": { "keyword": "맛집" } }
      ]
    },
    {
      "id": "blk_03",
      "type": "CAPTURE_UPLOAD_WITH_SUBMIT",
      "order": 3,
      "config": { "instruction": "스크린샷을 업로드하세요" },
      "logics": [],
      "verification": {
        "template_id": "vtpl_01",
        "type": "template_match"
      }
    }
  ]
}
```

## 3. 이미지 검증 플로우

```
App/Web Client          Worker              Rocky Server           D1
──────────────          ──────              ────────────           ──
1. 캡처 이미지 업로드
   (CAPTURE_UPLOAD_WITH_SUBMIT)
        │
        ▼
                2. verification_template 조회
                   (기대 이미지, 매칭 설정)
                        │
                        ▼
                3. Rocky 서버로 전송 ──────→ 4. OpenCV 분석
                   - 원본 이미지                 - Template matching
                   - 템플릿 이미지               - ORB feature detection
                   - 매칭 설정                   - SIFT keypoint matching
                                                 - 임계값 비교
                                                      │
                                                 ┌────┴────┐
                                                 ▼         ▼
                                               PASS      FAIL
                                                 │         │
                5. 결과 수신 ←──────────────────┘         │
                        │                                  │
                        ▼                                  ▼
                6. mission_verifications ────────→ 결과 저장
                   INSERT (pass/fail)
                        │
                        ▼
                7. 참여 로직 진행
                   (pass 시 다음 단계)
                   (fail 시 재시도 안내)
```

### Rocky Server 검증 타입

| Type | 알고리즘 | 용도 |
|------|----------|------|
| `template_match` | OpenCV Template Matching | 정확한 UI 요소 확인 |
| `orb_match` | ORB Feature Detection | 회전/크기 변환된 이미지 매칭 |
| `sift_match` | SIFT Keypoint Matching | 고정밀 특징점 매칭 |
| `region_check` | ROI(Region of Interest) 분석 | 특정 영역 존재 여부 확인 |

## 4. 템플릿 기반 페이지 생성 플로우

```
HQ 운영자                     시스템
──────────                     ──────
1. 미션 타입 선택
   (예: NAVER_PLACE_SAVE)
        │
        ▼
                    2. 기본 템플릿 로드
                       └─ 9개 블록 자동 구성:
                          ├─ STEP_CARD (1단계)
                          ├─ STEP_CARD (2단계)
                          ├─ STEP_CARD (3단계)
                          ├─ BRAND_NAME_DISPLAY
                          ├─ EXTERNAL_BUTTON
                          ├─ DEEP_LINK_BUTTON
                          ├─ CAPTURE_UPLOAD
                          ├─ CHECKLIST
                          └─ WARNING_NOTICE
                            │
3. 블록 커스터마이징 ←────┘
   - 텍스트 수정
   - 이미지 교체
   - 로직 파라미터 조정
   - 블록 추가/삭제
        │
4. 저장 + 퍼블리시
```

### 기본 템플릿 블록 구성

#### NAVER_PLACE_SAVE (9 blocks)

```
┌─────────────────────────────┐
│ 1. STEP_CARD                │  "네이버 앱을 열어주세요"
├─────────────────────────────┤
│ 2. STEP_CARD                │  "매장을 검색하세요"
├─────────────────────────────┤
│ 3. STEP_CARD                │  "저장 버튼을 눌러주세요"
├─────────────────────────────┤
│ 4. BRAND_NAME_DISPLAY       │  매장명 표시 + 복사
├─────────────────────────────┤
│ 5. EXTERNAL_BUTTON          │  "네이버 검색하기" → logic: SEARCH_AND_CLICK
├─────────────────────────────┤
│ 6. DEEP_LINK_BUTTON         │  "네이버 앱에서 열기" → logic: PATH_VALIDATION
├─────────────────────────────┤
│ 7. CAPTURE_UPLOAD           │  "저장 완료 캡처 업로드"
├─────────────────────────────┤
│ 8. CHECKLIST                │  "저장 완료 확인" → logic: CLICK_REQUIRED
├─────────────────────────────┤
│ 9. WARNING_NOTICE           │  "30일간 저장 유지 필요"
└─────────────────────────────┘
```

## 5. 버전 관리 + 롤백 플로우

```
HQ 운영자                     시스템
──────────                     ──────
1. 버전 목록 조회 ──────────→ 버전 히스토리 반환
                               v1 (published, 2026-04-01)
                               v2 (draft, 2026-04-05)
                               v3 (published, 2026-04-10) ← current
        │
2. v1 선택 → 롤백 요청 ──→ 3. v1 블록 트리 복원
                               → 새 버전 v4 생성
                               (v1 내용 기반)
                                  │
4. 프리뷰 확인 ←──────────── v4 프리뷰
        │
5. 퍼블리시 ──────────────→ 6. v4를 published로
                               KV 캐시 갱신
```

## 6. 캐시 무효화 전략

```
퍼블리시 이벤트
      │
      ▼
┌─────────────────────────┐
│ 1. KV PUT page:{id}    │  새 블록 트리 캐시
│ 2. KV PUT page:{id}:ts │  타임스탬프 갱신
│ 3. 이전 캐시 자동 대체   │
└─────────────────────────┘
```

- KV 캐시 TTL: 24시간 (퍼블리시 시 즉시 갱신)
- 버전 불일치 감지: 클라이언트가 version 비교 → 불일치 시 재요청
