# Products 도메인 — 데이터 구조

> **최종 업데이트**: 2026-04-16

## 0A. 2026-04-16 — 동적 필드 아키텍처 규약

상품별 주문 입력 폼은 동적 필드로 구성된다. 아래 규약을 지키지 않으면 UI 깨짐/이중 구현 발생.

### 그룹 구조

- **테이블**: `product_field_groups` (`id`, `product_id`, `code`, `name`, `is_system`, `sort_order`)
- **`product_fields.group_id`**: 필드 소속 그룹. null 이면 렌더 시 "기타" 그룹으로 묶임
- **시스템 그룹 2개** (자동 생성, `product.service.ts createProduct`):
  - `basic` (is_system=0) — 사용자 이름 변경/삭제 가능
  - `schedule_quantity` (is_system=1) — **삭제 불가**. 일정/수량 자동 렌더 (start_date, end_date, daily_qty / manual qty). 위치 변경만 가능.
- 시스템 그룹 삭제 시도 → `ProductError("SYSTEM_GROUP")` 403

### 필드 타입 카탈로그 (`src/lib/db/schema/products.ts FIELD_TYPES`)

| 타입 | 저장 형식 | 렌더 |
|------|-----------|------|
| TEXT / TEXTAREA / URL / NUMBER / DATE | plain | 표준 input |
| SELECT | plain | `<select>` |
| MULTI_SELECT | JSON 배열 `["a","b"]` | **버튼 칩 토글** (select multiple 아님) |
| TOGGLE / FILE | plain / key | |
| IMAGE | JSON 배열 of R2 keys | `AuthedImage` (Bearer fetch → blob URL) |
| ADDRESS | JSON `{zip,addr,detail}` | 카카오 postcode inline + 상세주소 |
| MISSION_OPTIONS | JSON 배열 of option codes | 8개 고정 카탈로그(`mission-options.ts`) 아이콘 체크박스 |
| TAGS | JSON 배열 | Enter/콤마 추가, Backspace 삭제 |

**새 필드 타입 추가 시 갱신 필요**:
1. `FIELD_TYPES` enum
2. FieldBuilder 의 `FIELD_TYPE_LABELS`
3. 클라이언트 `page.tsx` renderField switch
4. `SteppedOrderForm` 의 `ReviewValue`
5. `OrderDetailModal`
6. 주문 상세 페이지 `FieldValueDisplay`

헬퍼는 기존 재사용: `AuthedImage` / `formatAddressDisplay` / `parseMissionOptions` / `parseTags`.

### 렌더 모드 (`products.field_render_mode`)

- **inline** (기본): 6개 order-form variant 중 선택된 디자인 렌더
- **step**: variant 무시, `SteppedOrderForm` 사용. 좌: 스텝 / 우: sticky OrderSummary. 각 그룹 = 1 스텝. 마지막 = "확인 및 주문" 스텝

### 조건부 노출 (`conditionJson`)

- 형식: `{field, op: eq/ne/in/nin/truthy/falsy, value}`
- 평가: `src/lib/utils/field-condition.ts evaluateCondition()`
- 클라이언트: `visibleFields` 필터 + `SteppedOrderForm.canAdvance` 검증
- **백엔드**: `order.service.ts createOrder` 도 동일 평가 — 숨겨진 필드는 필수 검증 스킵 (빠지면 "방문 주소 누락" 같은 오류)
- 주문 상세: 조건 false 필드는 렌더하지 않음

### 공용 렌더 헬퍼

- `buildRenderGroups(product)` — DB 그룹 기반 `RenderGroup[]`. 그룹 없으면 가상 basic + schedule_quantity fallback
- `RenderedGroup` (`order-form-shared.tsx`) — 그룹 1개 렌더. schedule_quantity 면 자동 날짜 + 수량 블록
- `ManualQuantityInput` — daily qty 필드 없을 때 fallback. total 모드면 "모집 인원" 라벨
- 6개 variant 전부 `FormFields` → `buildRenderGroups` 사용

### FieldBuilder 상태 관리

- `onChange` / `onGroupsChange` props 는 **`React.Dispatch<SetStateAction<T>>`**. 모든 핸들러는 **functional updater** 필수.
- **Why**: `updateRow` 에서 optionsJson 과 defaultValue 연속 업데이트 시 stale closure 로 첫 호출이 덮어써지는 버그 발생 → functional 로 해결.
- **How**: 새 상태 업데이트 로직은 반드시 `setX((prev) => ...)` 패턴. 값 직접 전달 금지.

### D1 파라미터 제한

- `replaceProductFields` 는 일괄 insert 시 **5행 단위 청크** (컬럼 15개 × 5 = 75 파라미터)
- ~100 파라미터 초과 시 "too many SQL variables" 500 에러

---

## 0. 2026-04-15 변경

## 0. 2026-04-15 변경

### 0.1 코드 regex 완화

`product_types.code`, `product_sub_types.code` 의 validator regex:

```
이전:  /^[A-Z][A-Z0-9_]*$/    (대문자만)
현재:  /^[A-Za-z0-9][A-Za-z0-9_-]*$/   (대소문자 + 숫자 + _/-)
```

매체 코드(`media_sources.code`)도 동일한 regex 적용.

### 0.2 코드 변경 시 참조 테이블 cascade

PATCH `/v1/hq/product-types/:id` 또는 `/v1/hq/sub-types/:id` 로 `code` 변경 시 **서비스 레이어가 참조 테이블을 자동 UPDATE**.

| 변경 대상 | 반영되는 테이블 |
|-----------|----------------|
| product_types.code | products.product_type, product_sub_types.product_type, media_product_settings.product_type_code |
| product_sub_types.code | products.sub_type_code (same product_type 범위), media_product_settings.sub_type_code |

- **중복 체크**: 변경할 코드가 이미 존재하면 `CODE_EXISTS` 에러
- 주문(`orders`)은 `product_id` FK로 연결되므로 code 변경 영향 없음

### 0.3 Hard delete + 참조 차단

DELETE `/v1/hq/product-types/:id` 와 `/v1/hq/sub-types/:id`:

- **Hard delete** (기존의 soft delete `isActive=0` 아님)
- 참조가 있으면 `IN_USE` 에러 반환 예: `"사용 중이라 삭제 불가: 상품 3개, 매체 설정 2개"`
- 비활성화(soft)는 별도 PATCH `{ "isActive": 0 }` 로 가능 (UI에서 비활성/활성화 토글 버튼 병존)

### 0.4 상품 편집 탭 구조 (UI)

`/products/:id/edit` 3탭:
1. **상품 정보** — ProductForm basic section
2. **주문 입력 필드** — ProductForm fields section
3. **노출 매체** — `MediaMappingSection` (상품 × 매체 weighted 분배 + 가중치 합계 100 검증)



## 1. DB 스키마

### 1.1 `products` (상품 = 미션 상품)

```sql
CREATE TABLE products (
    product_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    mission_type          TEXT NOT NULL,           -- NAVER_PLACE_QUIZ, NAVER_PLACE_SAVE, SHOP_VISIT, ...
    title                 TEXT NOT NULL,
    description           TEXT NULL,
    base_cost             REAL NOT NULL,           -- 본사 원가 (HQ only)
    min_price             REAL NOT NULL,           -- 총판 판매 하한
    default_limit_policy  INTEGER NULL,            -- FK → limit_policies.policy_id
    default_fulfillment   REAL NOT NULL,           -- 기본 실참여율 (%, 예: 30.00)
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_by            INTEGER NULL,            -- FK → users.user_id
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_products_type ON products(mission_type);
CREATE INDEX idx_products_active ON products(is_active);
```

### 1.2 `distributor_products` (총판별 판매 상품)

```sql
CREATE TABLE distributor_products (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    distributor_id        INTEGER NOT NULL,        -- FK → distributors.distributor_id
    product_id            INTEGER NOT NULL,         -- FK → products.product_id
    sale_price            REAL NOT NULL,            -- 총판 판매가 (>= min_price)
    is_visible            INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(distributor_id, product_id)
);

CREATE INDEX idx_dp_distributor ON distributor_products(distributor_id);
CREATE INDEX idx_dp_product ON distributor_products(product_id);
```

### 1.3 `participation_logics` (참여 로직 모듈 레지스트리)

```sql
CREATE TABLE participation_logics (
    logic_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code                  TEXT NOT NULL UNIQUE,     -- DWELL_TIME, SCROLL_DEPTH, CLICK_REQUIRED, ...
    name                  TEXT NOT NULL,
    description           TEXT NULL,
    default_params        TEXT NULL,                -- JSON: {"min_seconds": 10}
    verify_side           TEXT NOT NULL,            -- client, server, both
    severity              TEXT NOT NULL,            -- soft (경고), hard (참여 무효)
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 1.4 `product_logics` (상품별 로직 조합)

```sql
CREATE TABLE product_logics (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id            INTEGER NOT NULL,         -- FK → products.product_id
    logic_id              INTEGER NOT NULL,          -- FK → participation_logics.logic_id
    sequence              INTEGER NOT NULL,          -- 실행 순서 (1, 2, 3, ...)
    params_override       TEXT NULL,                 -- JSON: 기본 파라미터 덮어쓰기
    is_required           INTEGER NOT NULL DEFAULT 1,
    UNIQUE(product_id, logic_id)
);

CREATE INDEX idx_pl_product_seq ON product_logics(product_id, sequence);
```

### 1.5 `limit_policies` (참여 제한 정책)

```sql
CREATE TABLE limit_policies (
    policy_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT NOT NULL,
    scope                 TEXT NOT NULL,            -- global, product, mission, distributor
    rule_json             TEXT NOT NULL,            -- JSON: 다축 제한 룰셋
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 1.6 `time_distribution_policies` (시간대별 분배 프로파일)

```sql
CREATE TABLE time_distribution_policies (
    policy_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT NOT NULL,            -- KR-WEEKDAY-DEFAULT, KR-WEEKEND, ...
    scope                 TEXT NOT NULL,            -- global, product, distributor
    scope_id              INTEGER NULL,             -- product_id 또는 distributor_id
    weights_json          TEXT NOT NULL,            -- JSON: [{"hour":7,"weight":6}, ... 24시간]
    hard_cap_per_bucket   INTEGER NULL,             -- bucket당 절대 상한
    rate_cap_per_minute   INTEGER NULL,             -- 분당 상한
    warmup_ratio          REAL DEFAULT 0.7,         -- 첫 bucket 감쇠
    jitter_pct            REAL DEFAULT 0.1,         -- 버킷 내 난수 편차
    active_hours_start    INTEGER DEFAULT 7,        -- 활동 시작 시
    active_hours_end      INTEGER DEFAULT 23,       -- 활동 종료 시
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_tdp_scope ON time_distribution_policies(scope, scope_id);
```

### 1.7 `product_fields` (상품별 동적 입력 필드)

```sql
CREATE TABLE product_fields (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id            INTEGER NOT NULL,         -- FK → products.product_id
    field_key             TEXT NOT NULL,             -- 고유 키 (예: place_url, keyword)
    field_type            TEXT NOT NULL,             -- TEXT, TEXTAREA, URL, NUMBER, SELECT, MULTI_SELECT, TOGGLE, DATE, FILE
    label                 TEXT NOT NULL,             -- UI 표시 라벨
    placeholder           TEXT NULL,
    help_text             TEXT NULL,
    is_required           INTEGER NOT NULL DEFAULT 1,
    default_value         TEXT NULL,
    options_json          TEXT NULL,                 -- SELECT/MULTI_SELECT용 옵션 (JSON 배열 또는 콤마 구분)
    validation_json       TEXT NULL,                 -- JSON: {minLength, maxLength, min, max, pattern}
    sort_order            INTEGER NOT NULL DEFAULT 0,
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(product_id, field_key)
);

CREATE INDEX idx_pf_product_order ON product_fields(product_id, sort_order);
```

### 1.8 `product_categories` (상품 카테고리)

```sql
CREATE TABLE product_categories (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT NOT NULL,
    slug                  TEXT NOT NULL UNIQUE,
    description           TEXT NULL,
    sort_order            INTEGER NOT NULL DEFAULT 0,
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 동적 필드 전체 활용 흐름

동적 필드(`product_fields`)는 상품 등록부터 주문 완료까지 전 과정에서 사용된다:

| 단계 | 사용 위치 | 설명 |
|------|-----------|------|
| **1. 상품 등록** | HQ 어드민 → 상품 폼 | 관리자가 필드 설정 (타입, 라벨, 필수 여부, 최소/최대 등) |
| **2. 주문 생성 폼** | 클라이언트 주문 페이지 | `GET /products/:id/fields`로 필드 목록 조회 → 동적 폼 렌더링 |
| **3. 주문 입력값 저장** | `POST /client/orders` | 입력값을 `order_field_values` 테이블에 저장 (주문-필드-값 매핑) |
| **4. 주문서 확인** | HQ/DS/CL 주문 상세 | `order_field_values` 조회 → 필드 라벨+값 표시 |
| **5. 미션 실행** | Workers (Phase 3) | 필드값(URL, 키워드 등)을 미션 실행에 활용 |

### `order_field_values` (주문별 필드 입력값)

```sql
CREATE TABLE order_field_values (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id              INTEGER NOT NULL,          -- FK → orders.order_id
    field_key             TEXT NOT NULL,              -- product_fields.field_key 참조
    field_value           TEXT NOT NULL,              -- 입력된 값
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(order_id, field_key)
);

CREATE INDEX idx_ofv_order ON order_field_values(order_id);
```

> **주문 생성 시 검증**: 클라이언트가 주문 생성 API를 호출하면, 해당 상품의 `product_fields`를 조회하여 `is_required` 필드 누락 여부, `validation_json`의 최소/최대 규칙을 서버 측에서 재검증한다.

## 2. 주요 관계

```
products (1) ──< distributor_products >── (1) distributors
products (1) ──< product_logics >── (1) participation_logics
products (1) ── limit_policies (n:1, default_limit_policy)
products (1) ── time_distribution_policies (n:1, optional override)
```

## 3. API 엔드포인트

### 3.1 HQ API — 상품 CRUD (`/v1/hq/products`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/hq/products` | 상품 목록 (필터: mission_type, is_active) | HQ-Admin |
| `POST` | `/v1/hq/products` | 상품 등록 (원가·정책) | HQ-Admin |
| `GET` | `/v1/hq/products/{id}` | 상품 상세 (로직 조합 포함) | HQ-Admin |
| `PATCH` | `/v1/hq/products/{id}` | 상품 수정 | HQ-Admin |
| `DELETE` | `/v1/hq/products/{id}` | 상품 비활성화 (soft delete) | HQ-Admin |

### 3.2 HQ API — 로직 관리 (`/v1/hq/logics`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/hq/logics` | 참여 로직 모듈 목록 | HQ-Admin |
| `POST` | `/v1/hq/logics` | 로직 모듈 생성/수정 | HQ-Admin |
| `PUT` | `/v1/hq/products/{id}/logics` | 상품 로직 조합 설정 (전체 교체) | HQ-Admin |

### 3.3 HQ API — 정책 관리

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `POST` | `/v1/hq/policies` | 제한 정책 생성 | HQ-Admin |
| `GET` | `/v1/hq/time-policies` | 시간 분배 정책 목록 | HQ-Admin |
| `POST` | `/v1/hq/time-policies` | 시간 분배 정책 생성/수정 | HQ-Admin |

### 3.4 DS API — 총판 상품 가격 설정 (`/v1/ds/products`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/ds/products` | 진열 가능 상품 목록 | DS-Admin |
| `PATCH` | `/v1/ds/products/{id}/price` | 판매가 설정 (유일한 총판 설정 권한) | DS-Admin |

## 4. 비즈니스 규칙 및 제약 조건

### 가격 정책
- `base_cost` <= `min_price` 필수 (상품 생성/수정 시 검증)
- `sale_price` >= `min_price` 필수 (총판 가격 설정 시 검증)
- 기존 주문이 있는 상품의 원가 변경 시, 기존 주문의 `unit_price`는 스냅샷이므로 영향 없음

### 권한 분리
- 상품 생성/수정/삭제: **HQ-Admin only**
- 로직 조합 설정: **HQ-Admin only**
- 판매가 설정: **DS-Admin only** (본사 하한 이상)
- 원가/단가 조회: **HQ-Admin only** (총판/클라이언트에게 비노출)

### 로직 조합
- 하나의 상품에 여러 로직 모듈을 `sequence` 순서로 조합
- 동일 상품에 동일 로직 중복 불가 (`UNIQUE(product_id, logic_id)`)
- `is_required = true`인 로직이 `hard` severity로 실패하면 참여 무효
- `params_override`가 null이면 로직 모듈의 `default_params` 사용
