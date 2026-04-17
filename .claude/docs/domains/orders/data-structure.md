# Orders 도메인 — 데이터 구조

> **최종 업데이트**: 2026-04-15

## 0. 2026-04-15 변경

### 0.1 orders 실행기간 추가

`orders` 테이블에 `start_date`, `end_date` (TEXT, ISO date, nullable) 컬럼 추가. 매체 미션 리스트 노출 시점 결정에 사용.

- `start_date IS NULL` → 즉시 시작
- `end_date IS NULL` → 무기한
- 미션 리스트 필터: `(start_date IS NULL OR start_date <= today) AND (end_date IS NULL OR end_date >= today)`

### 0.2 `order_media_allocations` (주문 × 매체 할당)

주문이 `running` 상태로 전환되는 순간 `product_media_mappings.weight` 기반으로 자동 생성. **미션 송출의 실제 단위**. 주문 하나가 매체 N개로 쪼개진 할당 N개로 존재.

```sql
CREATE TABLE order_media_allocations (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id           INTEGER NOT NULL,
    media_id           INTEGER NOT NULL,
    weight             INTEGER NOT NULL,          -- 스냅샷
    allocated_quantity INTEGER NOT NULL,
    consumed_quantity  INTEGER NOT NULL DEFAULT 0,
    unit_cost          REAL NOT NULL,             -- 스냅샷 (media_product_settings.unit_price at allocation time)
    is_active          INTEGER NOT NULL DEFAULT 1,
    created_at         TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at         TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(order_id, media_id)
);
```

- 배분 공식: `allocated_quantity = floor(order.quantity * weight / weight_sum)`. 라운딩 오차는 최대 weight 매체에 몰아줌.
- 소진 시(consumed == allocated) 서비스가 `is_active=0` 자동 전환.
- `unit_cost` 스냅샷은 **매체 단가가 나중에 바뀌어도 기존 주문 비용에 영향 없도록** 보존.

### 0.3 `media_participations` (매체 참여 로그, append-only)

```sql
CREATE TABLE media_participations (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    allocation_id           INTEGER NOT NULL,
    order_id                INTEGER NOT NULL,
    media_id                INTEGER NOT NULL,
    external_user_key       TEXT,
    external_transaction_id TEXT,
    unit_cost               REAL NOT NULL,                        -- 참여 시점 스냅샷
    status                  TEXT NOT NULL DEFAULT 'confirmed'
                            CHECK(status IN ('confirmed','pending','rejected')),
    ip_address              TEXT,
    raw_payload             TEXT,                                  -- JSON
    created_at              TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(media_id, external_transaction_id)
);
```

- **Append-only**. UPDATE/DELETE 금지. 잔여 수량 / 집계는 SUM 으로 계산.
- `external_transaction_id` unique (media 단위) → 매체가 같은 거래를 재통지해도 멱등.
- 1건 기록 시 service 가 `allocation.consumed_quantity++` 도 함께 수행.

## 1. DB 스키마

### 1.1 `orders` (주문)

```sql
CREATE TABLE orders (
    order_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    distributor_id        INTEGER NOT NULL,         -- FK → distributors.distributor_id
    client_id             INTEGER NOT NULL,          -- FK → users.user_id (CL)
    product_id            INTEGER NOT NULL,          -- FK → products.product_id
    quantity              INTEGER NOT NULL,           -- 주문 건수 (N)
    unit_price            REAL NOT NULL,             -- 주문 시점 단가 스냅샷
    total_price           REAL NOT NULL,             -- quantity * unit_price
    status                TEXT NOT NULL DEFAULT 'pending',
                                                     -- pending, running, completed, canceled
    real_quota            INTEGER NULL,               -- 실제 집행 수 (HQ only)
    synth_quota           INTEGER NULL,               -- 합성 수 (HQ only)
    fulfillment_ratio     REAL NULL,                  -- 주문 시점 스냅샷 (%, 예: 30.00)
    distribution_policy   TEXT NULL,                  -- JSON: 시간대 분배 정책 스냅샷
    seed                  TEXT NULL,                  -- SHA-256 (합성 로그 결정적 생성용)
    track                 TEXT DEFAULT 'standard',    -- standard, reviewer (리뷰어 트랙)
    canceled_at           TEXT NULL,
    cancel_reason         TEXT NULL,
    completed_at          TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_orders_distributor ON orders(distributor_id);
CREATE INDEX idx_orders_client ON orders(client_id);
CREATE INDEX idx_orders_product ON orders(product_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at);
```

### 1.2 `participation_logs` (참여 로그 — 실/합성 통합)

```sql
CREATE TABLE participation_logs (
    log_id                INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id              INTEGER NOT NULL,          -- FK → orders.order_id
    mission_id            INTEGER NULL,
    participated_at       TEXT NOT NULL,              -- ISO 8601 (ms 정밀도)
    ip                    BLOB NULL,                  -- v4/v6 binary (16 bytes)
    ip_network            TEXT NULL,                  -- /24 네트워크 라벨
    adid_hash             TEXT NULL,                  -- SHA-256 (64 chars)
    device_os             TEXT NULL,                  -- Android, iOS, ...
    device_model          TEXT NULL,
    user_agent_hash       TEXT NULL,                  -- SHA-256
    result_code           TEXT NOT NULL DEFAULT 'SUCCESS',
                                                      -- SUCCESS, VERIFY_FAIL, TIMEOUT, ...
    reward_amount         REAL DEFAULT 0,
    is_synth              INTEGER NOT NULL DEFAULT 0, -- 외부 비노출
    synth_seed            TEXT NULL,                   -- 재현성 확보용
    source                TEXT DEFAULT 'standard',     -- standard, reviewer
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_pl_order_time ON participation_logs(order_id, participated_at);
CREATE INDEX idx_pl_is_synth ON participation_logs(is_synth);
CREATE INDEX idx_pl_created ON participation_logs(created_at);
```

> **D1 파티셔닝 참고**: D1은 SQLite 기반이므로 MySQL의 RANGE 파티셔닝 불가. 대신 `participated_at` 기반 인덱스와 Cloudflare Queues를 통한 비동기 집계로 대응. 대량 데이터는 R2로 아카이빙.

### 1.3 `synth_generation_audit` (합성 로그 생성 감사)

```sql
CREATE TABLE synth_generation_audit (
    audit_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id              INTEGER NOT NULL,
    algo_version          TEXT NOT NULL,              -- 합성 알고리즘 버전
    synth_count           INTEGER NOT NULL,
    seed                  TEXT NOT NULL,
    generated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sga_order ON synth_generation_audit(order_id);
```

### 1.4 `order_mission_slots` (복합미션 슬롯 — 체험단)

```sql
CREATE TABLE order_mission_slots (
    slot_id               INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id              INTEGER NOT NULL,
    slot_type             TEXT NOT NULL,              -- simple, experience
    mission_type          TEXT NOT NULL,
    quantity              INTEGER NOT NULL,
    reward_amount         REAL NOT NULL,
    status                TEXT NOT NULL DEFAULT 'pending',
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_oms_order ON order_mission_slots(order_id);
```

### 1.5 `order_field_values` (주문별 동적 필드 입력값)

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

> **용도**: 상품의 `product_fields`에 정의된 동적 필드에 대해, 클라이언트가 주문 생성 시 입력한 값을 저장한다. 주문서 확인, 미션 실행(Phase 3) 등에서 참조.

## 2. 주요 관계

```
distributors (1) ──< orders >── (1) products
orders (1) ──< participation_logs
orders (1) ──< order_mission_slots
orders (1) ──< order_field_values
users (CL) (1) ──< orders
orders (1) ── synth_generation_audit (1:1)
orders (1) ── client_credit_ledger (debit/refund entries)
```

## 3. API 엔드포인트

### 3.1 클라이언트 API (`/v1/client`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `POST` | `/v1/client/orders` | 주문 생성 (잔액 부족 시 402 `INSUFFICIENT_CREDIT`) | CL |
| `GET` | `/v1/client/orders/{id}` | 주문 진행률 | CL |
| `GET` | `/v1/client/orders/{id}/logs` | 로그 조회 (실+합성 통합, `is_synth` 비노출) | CL |
| `GET` | `/v1/client/orders/{id}/logs?format=csv` | 로그 CSV 다운로드 | CL |

### 3.2 HQ API (`/v1/hq`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/hq/orders` | 전체 주문 목록 (필터: status, distributor_id, product_id) | HQ-Admin |
| `GET` | `/v1/hq/orders/{id}` | 주문 상세 (real_quota, synth_quota 포함) | HQ-Admin |
| `PATCH` | `/v1/hq/orders/{id}/fulfillment` | 실참여율 조정 (**신규 주문만 적용**) | HQ-Admin |
| `GET` | `/v1/hq/orders/{id}/logs?include_internal=true` | 로그 (is_synth 포함, 감사용) | HQ-Admin |
| `POST` | `/v1/hq/orders/{id}/cancel` | 주문 강제 취소 | HQ-Admin |
| `POST` | `/v1/hq/orders/{id}/slots` | 복합미션 슬롯 추가/수정 | HQ-Admin |

### 3.3 DS API (`/v1/ds`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/ds/orders` | 주문 조회 (본인 총판 스코프) | DS-Admin |
| `GET` | `/v1/ds/orders/{id}/logs` | 참여 로그 (합성 포함, 구분 불가) | DS-Admin |

## 4. 비즈니스 규칙 및 제약 조건

### 주문 생성
- 클라이언트 크레딧 잔액 >= `total_price` 필수 (부족 시 HTTP 402)
- 크레딧 차감은 **atomic** — `client_credit_ledger`에 debit 기록
- 주문 취소 시 크레딧 환불 (`credit_ledger`에 refund 기록)
- **동적 필드 검증**: 해당 상품의 `product_fields` 조회 → `is_required=1`인 필드 누락 검증 → `validation_json`(minLength/maxLength/min/max) 규칙 검증
- **동적 필드 저장**: 검증 통과 후 `order_field_values`에 field_key:value 쌍으로 INSERT
- **주문서 조회 시**: `order_field_values` + `product_fields`(라벨/타입) JOIN하여 표시

### Fulfillment Ratio
- 상품의 `default_fulfillment`를 기본값으로 사용
- HQ-Admin이 주문별/상품별로 조정 가능
- **기존 주문은 변경 불가** — 스냅샷 원칙
- 신규 주문부터만 변경된 비율 적용

### 합성 로그 보안
- `is_synth` 필드: 총판/클라이언트/매체 API 응답에서 **항상 제거**
- `synth_seed`, `real_quota`, `synth_quota`, `fulfillment_ratio`: 외부 **비노출**
- HQ-Admin 내부 감사 시에만 전체 필드 조회 가능

### 로그 정렬 규칙
- `ORDER BY participated_at ASC, log_id ASC` — 고정 정렬
- 몇 번 조회해도 **동일한 결과** 보장
- CSV 다운로드도 동일 쿼리 사용

### 데이터 보존
- 참여 로그는 **영구 보존** (아카이빙은 R2로)
- 합성 로그도 영구 보존 (삭제/재생성 불가)
- 감사 로그 별도 보존
