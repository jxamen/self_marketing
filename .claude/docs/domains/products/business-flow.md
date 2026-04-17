# Products 도메인 — 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 상품 생성 플로우 (HQ Only)

```
[HQ-Admin]                     [API Server]                   [D1]
   │                                │                           │
   │── POST /v1/hq/products ──────>│                           │
   │   {                            │                           │
   │     mission_type,              │                           │
   │     title,                     │                           │
   │     base_cost,                 │                           │
   │     min_price,                 │                           │
   │     default_fulfillment,       │                           │
   │     default_limit_policy       │                           │
   │   }                            │                           │
   │                                │── 미션 타입 유효성 검증 ──>│
   │                                │── base_cost < min_price 검증 │
   │                                │── products INSERT ────────>│
   │                                │── 감사 로그 기록 ──────────>│
   │<── 201 Created ───────────────│                           │
```

### 핵심 규칙
- 상품 생성은 **HQ-Admin only** (총판/클라이언트 접근 불가)
- `base_cost` (원가) ≤ `min_price` (총판 하한가) 필수
- `default_fulfillment`: 기본 실참여율 (%) — 주문 시 스냅샷
- 상품 삭제는 soft delete (`is_active = 0`)
- 이미 주문이 존재하는 상품은 원가 변경 시 기존 주문에 영향 없음

## 1-B. 상품 입력 필드 설정 플로우 (HQ Only)

```
[HQ-Admin]                     [API Server]                   [D1]
   │                                │                           │
   │── POST /v1/hq/products ──────>│                           │
   │<── 201 Created { id: 42 } ────│                           │
   │                                │                           │
   │── PUT /v1/hq/products/42/fields ──>│                      │
   │   {                            │                           │
   │     fields: [                  │                           │
   │       { field_key: "place_url",│                           │
   │         field_type: "URL",     │                           │
   │         label: "플레이스 URL", │                           │
   │         placeholder: "https://map.naver.com/...",          │
   │         is_required: 1,        │                           │
   │         validation_json:       │                           │
   │           '{"minLength":10}' },│                           │
   │       { field_key: "keyword",  │                           │
   │         field_type: "TEXT",    │                           │
   │         label: "검색 키워드",  │                           │
   │         is_required: 1,        │                           │
   │         validation_json:       │                           │
   │           '{"minLength":1,     │                           │
   │             "maxLength":50}' },│                           │
   │       { field_key: "daily_qty",│                           │
   │         field_type: "NUMBER",  │                           │
   │         label: "1일 참여수",   │                           │
   │         is_required: 0,        │                           │
   │         default_value: "100",  │                           │
   │         validation_json:       │                           │
   │           '{"min":1,"max":5000}' }                         │
   │     ]                          │                           │
   │   }                            │                           │
   │                                │── 기존 필드 DELETE ────────>│
   │                                │── 새 필드 INSERT ──────────>│
   │<── 200 OK ────────────────────│                           │
```

### 핵심 규칙
- 필드 설정은 **전체 교체(PUT)** 방식 — 개별 수정 없음
- `field_key`는 상품 내 고유 (`UNIQUE(product_id, field_key)`)
- `validation_json` 지원 속성:
  - TEXT/TEXTAREA/URL: `minLength`, `maxLength`, `pattern`
  - NUMBER: `min`, `max`
- 필드 타입: TEXT, TEXTAREA, URL, NUMBER, SELECT, MULTI_SELECT, TOGGLE, DATE, FILE
- SELECT/MULTI_SELECT는 `options_json`에 옵션 값 저장
- 상품당 최대 30개 필드

### 주문 생성 시 동적 필드 활용 흐름

```
[클라이언트]                   [API Server]                   [D1]
   │                                │                           │
   │── GET /v1/client/products/{id}/fields ──>│                │
   │<── 필드 목록 반환 ─────────────│                           │
   │   [ { field_key, field_type,   │                           │
   │       label, placeholder,      │                           │
   │       is_required,             │                           │
   │       validation_json, ... } ] │                           │
   │                                │                           │
   │── (프론트에서 동적 폼 렌더링)  │                           │
   │── (사용자 입력)                │                           │
   │                                │                           │
   │── POST /v1/client/orders ─────>│                           │
   │   {                            │                           │
   │     product_id: 42,            │                           │
   │     quantity: 100,             │                           │
   │     fields: {                  │                           │
   │       place_url: "https://...",│                           │
   │       keyword: "강남 맛집",    │                           │
   │       daily_qty: 50            │                           │
   │     }                          │                           │
   │   }                            │                           │
   │                                │── product_fields 조회 ────>│
   │                                │── 필수 필드 검증 ──────────│
   │                                │── validation_json 규칙 검증│
   │                                │── orders INSERT ──────────>│
   │                                │── order_field_values INSERT│
   │<── 201 Created ───────────────│                           │
```

### 주문서 확인 시 동적 필드 표시

```
[HQ/DS/CL]                    [API Server]                   [D1]
   │                                │                           │
   │── GET /v1/hq/orders/{id} ────>│                           │
   │                                │── orders 조회 ────────────>│
   │                                │── order_field_values 조회 ─>│
   │                                │── product_fields 조회 ────>│
   │<── {                           │     (라벨 매핑용)          │
   │      order: { ... },           │                           │
   │      fields: [                 │                           │
   │        { label: "플레이스 URL",│                           │
   │          field_key: "place_url",│                          │
   │          field_type: "URL",    │                           │
   │          value: "https://..." },│                          │
   │        { label: "검색 키워드", │                           │
   │          field_key: "keyword", │                           │
   │          value: "강남 맛집" }, │                           │
   │        ...                     │                           │
   │      ]                         │                           │
   │    } ──────────────────────────│                           │
```

## 2. 로직 조합 설정 플로우

```
[HQ-Admin]                     [API Server]                   [D1]
   │                                │                           │
   │── GET /v1/hq/logics ─────────>│                           │
   │<── 참여 로직 모듈 목록 ────────│                           │
   │   [DWELL_TIME, SCROLL_DEPTH,   │                           │
   │    CLICK_REQUIRED, ...]         │                           │
   │                                │                           │
   │── PUT /v1/hq/products/{id}/logics ──>│                    │
   │   [                            │                           │
   │     { logic_id: 1,             │                           │
   │       sequence: 1,             │                           │
   │       params_override:         │                           │
   │         { min_seconds: 15 },   │                           │
   │       is_required: true },     │                           │
   │     { logic_id: 3,             │                           │
   │       sequence: 2,             │                           │
   │       params_override: null,   │                           │
   │       is_required: false }     │                           │
   │   ]                            │                           │
   │                                │── 기존 조합 DELETE ────────>│
   │                                │── 새 조합 INSERT ──────────>│
   │<── 200 OK ────────────────────│                           │
```

### 로직 모듈 구조
- 각 로직 모듈은 `participation_logics` 테이블에 등록
- `verify_side`: client (프론트), server (백엔드), both (양쪽)
- `severity`: soft (경고만), hard (참여 무효)
- `default_params`: JSON 기본 파라미터 (상품별 override 가능)

### 대표 로직 모듈 예시

| 코드 | 설명 | 기본 파라미터 |
|------|------|---------------|
| `DWELL_TIME` | 체류 시간 확인 | `{ "min_seconds": 10 }` |
| `SCROLL_DEPTH` | 스크롤 깊이 확인 | `{ "min_percent": 70 }` |
| `CLICK_REQUIRED` | 특정 요소 클릭 필수 | `{ "target_selector": ".btn" }` |
| `QUIZ_ANSWER` | 퀴즈 정답 확인 | `{ "answer": "..." }` |
| `CAPTURE_UPLOAD` | 스크린샷 업로드 | `{ "template_id": 1 }` |
| `BACK_PREVENTION` | 뒤로가기 방지 | `{ "duration": 5 }` |

## 3. 총판 상품 진열 플로우

```
[HQ-Admin]                     [API Server]                   [D1]
   │                                │                           │
   │── (상품 생성 시 총판 노출       │                           │
   │    범위 설정)                   │                           │
   │                                │                           │
   │── distributor_products         │                           │
   │   INSERT (총판+상품 매핑) ─────>│── D1 저장 ──────────────>│
   │                                │                           │

[DS-Admin]                     [API Server]                   [D1]
   │                                │                           │
   │── GET /v1/ds/products ────────>│                           │
   │                                │── distributor_id 스코프 ──>│
   │<── 진열 가능 상품 목록 ────────│                           │
   │                                │                           │
   │── PATCH /v1/ds/products/{id}/price ─>│                    │
   │   { sale_price: 5000 }         │                           │
   │                                │── min_price 이상 검증 ────>│
   │                                │── sale_price 업데이트 ────>│
   │<── 200 OK ────────────────────│                           │
```

### 핵심 규칙
- 총판은 **판매가(sale_price) 설정만 가능** — 이것이 총판의 유일한 설정 권한
- `sale_price` >= `min_price` (본사 하한) 필수
- 총판은 상품 생성/수정/삭제 불가
- `is_visible`: 총판별 상품 노출 on/off

## 4. 상품 생명주기

```
┌──────────────┐
│    draft     │  ← 초안 (미공개)
└──────┬───────┘
       │ 관리자 활성화
       ▼
┌──────────────┐
│    active    │  ← 판매 중
└──────┬───────┘
       │ 비활성화 (soft delete)
       ▼
┌──────────────┐
│   inactive   │  ← 판매 중단 (기존 주문은 유지)
└──────────────┘
```

## 5. 미션 타입 어댑터 등록 플로우

```
[개발자]                       [코드베이스]
   │                                │
   │── 1. MissionTypeAdapter 구현 ──│
   │   - validateParticipation()    │
   │   - processResult()            │
   │   - getRewardCondition()       │
   │                                │
   │── 2. participation_logics에    │
   │   신규 로직 모듈 등록 ──────────│
   │                                │
   │── 3. mission_pages에           │
   │   기본 페이지 템플릿 등록 ──────│
   │                                │

[HQ-Admin]                     [API Server]
   │                                │
   │── 4. 상품 생성 시              │
   │   mission_type 선택 ──────────>│
   │── 5. 로직 조합 설정 ──────────>│
   │── 6. 미션 페이지 빌더에서      │
   │   페이지 구성 ────────────────>│
```

### 핵심 규칙
- 신규 미션 타입은 **어댑터 패턴**으로 추가
- 어댑터 인터페이스: `validateParticipation()`, `processResult()`, `getRewardCondition()`
- 코드 배포 후 `participation_logics`에 모듈 등록 → 상품에 조합 → 즉시 사용 가능
