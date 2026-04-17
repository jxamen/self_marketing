# Media 데이터 구조

> **최종 업데이트**: 2026-04-15

## 0. 2026-04-15 대규모 개편 요약

- `media_sources`에 `operation_mode` (self/partner), `allowed_ips`, `manager_user_id` 추가. `offerwall` 컬럼은 UI에서 제외 (운영모드와 의미 중복)
- `media_product_settings` 키를 **`(media_id, sub_type_code)`** 로 변경 (세부유형 단위로 단가/정렬/참여 관리)
- **신규**: `product_media_mappings` — 상품 × 매체 weighted 분배 (가중치 합계 100 강제)
- **신규**: `media_payload_fields` — (media_id, product_id, field_key) 단위 포스트백 페이로드 필드 정의. `value_source` = static / computed / from_product_field
- `media_users`, `media_user_permissions`, `media_sessions` 테이블은 **미구현 상태** (현재는 `users.role='media_user'` + `media_sources.manager_user_id` FK 로 대체)

## 0.1 신규 테이블 스키마

### product_media_mappings (신규)

상품과 매체의 M:N 매핑. 매체 간 분배는 `weight` 기반 (weighted 고정).

```sql
CREATE TABLE product_media_mappings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    media_id INTEGER NOT NULL REFERENCES media_sources(id) ON DELETE CASCADE,
    weight INTEGER NOT NULL DEFAULT 0 CHECK(weight >= 0 AND weight <= 100),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_pmm_product_media ON product_media_mappings(product_id, media_id);
```

**비즈니스 규칙**: 한 상품의 활성(is_active=1) 매핑의 `weight` 합계는 100이어야 함 (validator에서 강제).

### media_payload_fields (재구성, 0024)

(매체, 상품) 조합의 포스트백 페이로드 필드 정의.

```sql
CREATE TABLE media_payload_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL REFERENCES media_sources(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,                     -- 외부 API 페이로드 키
    label TEXT NOT NULL,
    field_type TEXT NOT NULL,                    -- TEXT/NUMBER/URL/DATE/JSON 등
    is_required INTEGER NOT NULL DEFAULT 0,
    value_source TEXT NOT NULL
        CHECK(value_source IN ('static', 'computed', 'from_product_field')),
    static_value TEXT,                           -- value_source=static
    computed_key TEXT,                           -- value_source=computed
    product_field_key TEXT,                      -- value_source=from_product_field
    transform TEXT,                              -- uppercase, format_date_ymd 등
    sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX idx_mpf_media_product_key ON media_payload_fields(media_id, product_id, field_key);
```

**computed_key 지원 값**: `participation_id`, `order_id`, `user_id`, `campaign_id`, `now_iso`, `now_unix`, `today_ymd`, `hmac_sig`, `result_code`, `status`

### media_sources 확장 컬럼

```sql
ALTER TABLE media_sources ADD COLUMN operation_mode TEXT NOT NULL DEFAULT 'self'
    CHECK(operation_mode IN ('self', 'partner'));  -- 자체운영(월말정산) vs 매체사운영(사전충전)
ALTER TABLE media_sources ADD COLUMN allowed_ips TEXT;           -- CSV/JSON 배열 (매체 호출 허용 IP)
ALTER TABLE media_sources ADD COLUMN manager_user_id INTEGER;    -- FK → users.id (담당자 — 역할 무관)
```

### media_product_settings (키 변경, 0026)

매체 × **세부유형** 단가/정렬/참여. 리워드 sub_type 만 정렬/일최대/재참여 노출.

```sql
CREATE TABLE media_product_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id INTEGER NOT NULL,
    sub_type_code TEXT NOT NULL,                      -- product_sub_types.code (source of truth)
    product_type_code TEXT NOT NULL,                  -- 빠른 필터용 (sub_type의 type)
    api_enabled INTEGER NOT NULL DEFAULT 1,
    sort_method TEXT NOT NULL DEFAULT 'sequential',   -- 리워드 전용
    daily_max_participation INTEGER NOT NULL DEFAULT 5,  -- 리워드 전용
    rejoin_limit_days INTEGER NOT NULL DEFAULT 1,     -- 리워드 전용
    unit_price REAL NOT NULL DEFAULT 0,               -- 단가 단일 소스
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_mps_media_subtype ON media_product_settings(media_id, sub_type_code);
```

**단가 단일화**: `product_media_mappings.unit_price` 는 제거됨. 단가는 `media_product_settings.unit_price` 한 곳에서만 관리.

## 0.2 마이그레이션 이력 (0023~0027)

| 파일 | 내용 |
|------|------|
| `0023_media_payload_fields.sql` | operation_mode, allowed_ips 추가, media_payload_fields 초기 생성 |
| `0024_product_media_mappings.sql` | product_media_mappings 신규 + media_payload_fields drop/recreate with product_id |
| `0025_product_media_unit_price.sql` | (중간 단계) product_media_mappings.unit_price 추가 |
| `0026_media_settings_subtype.sql` | unit_price 제거 + media_product_settings 키를 sub_type_code 로 변경 |
| `0027_media_manager_user.sql` | manager_user_id 추가 + idx |



## 1. DB 스키마 (D1)

### media_sources

매체 소스 정의. 어댑터 타입, 인증 정보, 연동 설정.

```sql
CREATE TABLE media_sources (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  name            TEXT NOT NULL,
  code            TEXT NOT NULL UNIQUE,        -- 매체 고유 코드
  adapter_type    TEXT NOT NULL,               -- PULL | PUSH | HYBRID
  api_endpoint    TEXT,                        -- Pull 모드 API URL
  api_key         TEXT,                        -- 암호화 저장
  api_secret      TEXT,                        -- 암호화 저장
  webhook_url     TEXT,                        -- Push 모드 Webhook URL
  hmac_secret     TEXT,                        -- Webhook HMAC 시크릿
  field_mapping   TEXT NOT NULL DEFAULT '{}',  -- JSON: 매체 필드 → 내부 필드 매핑
  config          TEXT NOT NULL DEFAULT '{}',  -- JSON: 추가 설정
  fetch_interval  INTEGER DEFAULT 300,         -- Pull 간격 (초)
  status          TEXT NOT NULL DEFAULT 'INACTIVE', -- INACTIVE | ACTIVE | SUSPENDED
  health_status   TEXT DEFAULT 'UNKNOWN',      -- HEALTHY | DEGRADED | UNHEALTHY | TIMEOUT | UNKNOWN
  last_health_check TEXT,
  failure_count   INTEGER NOT NULL DEFAULT 0,
  kill_switch     INTEGER NOT NULL DEFAULT 0,  -- 1이면 긴급 중단
  unit_price      REAL NOT NULL DEFAULT 0,     -- 건당 단가
  commission_rate REAL NOT NULL DEFAULT 0,     -- 수수료율 (0.0~1.0)
  created_by      TEXT,
  updated_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### media_users

매체 포탈 사용자.

```sql
CREATE TABLE media_users (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'VIEWER', -- VIEWER | MANAGER | ADMIN
  is_active       INTEGER NOT NULL DEFAULT 1,
  last_login_at   TEXT,
  invited_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id)
);
CREATE INDEX idx_media_users_media ON media_users(media_id);
```

### media_user_permissions

매체 사용자별 세부 권한.

```sql
CREATE TABLE media_user_permissions (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_user_id   TEXT NOT NULL,
  permission      TEXT NOT NULL,               -- VIEW_STATS | VIEW_SETTLEMENT | DOWNLOAD_LOGS | MANAGE_USERS
  granted         INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_user_id) REFERENCES media_users(id),
  UNIQUE(media_user_id, permission)
);
```

### media_sessions

매체 포탈 사용자 세션.

```sql
CREATE TABLE media_sessions (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_user_id   TEXT NOT NULL,
  token           TEXT NOT NULL UNIQUE,
  ip_address      TEXT,
  user_agent      TEXT,
  expires_at      TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_user_id) REFERENCES media_users(id)
);
CREATE INDEX idx_media_sessions_token ON media_sessions(token);
CREATE INDEX idx_media_sessions_expires ON media_sessions(expires_at);
```

### media_settlements

매체 정산 내역.

```sql
CREATE TABLE media_settlements (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  period_month    TEXT NOT NULL,               -- 2026-04
  total_participations INTEGER NOT NULL DEFAULT 0,
  completed_participations INTEGER NOT NULL DEFAULT 0,
  unit_price      REAL NOT NULL,
  gross_amount    REAL NOT NULL DEFAULT 0,     -- 총 금액
  commission      REAL NOT NULL DEFAULT 0,     -- 수수료
  net_amount      REAL NOT NULL DEFAULT 0,     -- 순 금액 (gross - commission)
  status          TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | CONFIRMED | PAID | CANCELLED
  confirmed_at    TEXT,
  confirmed_by    TEXT,
  paid_at         TEXT,
  payment_ref     TEXT,                        -- 지급 참조번호
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id),
  UNIQUE(media_id, period_month)
);
CREATE INDEX idx_media_settlements_status ON media_settlements(status, period_month);
```

### media_credit_balances

매체별 크레딧 잔액.

```sql
CREATE TABLE media_credit_balances (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL UNIQUE,
  balance         REAL NOT NULL DEFAULT 0,
  last_updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id)
);
```

### media_credit_ledger

매체 크레딧 원장. 모든 입출금 기록.

```sql
CREATE TABLE media_credit_ledger (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  type            TEXT NOT NULL,               -- CREDIT | DEBIT
  amount          REAL NOT NULL,
  balance_after   REAL NOT NULL,
  reason          TEXT NOT NULL,               -- SETTLEMENT_PAID | MANUAL_ADJUST | REFUND | ...
  reference_type  TEXT,                        -- settlement | manual
  reference_id    TEXT,
  created_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id)
);
CREATE INDEX idx_media_credit_ledger_media ON media_credit_ledger(media_id, created_at);
```

### media_daily_stats

일별 매체 통계.

```sql
CREATE TABLE media_daily_stats (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  date_key        TEXT NOT NULL,               -- 2026-04-12
  total_participations INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  failed          INTEGER NOT NULL DEFAULT 0,
  invalidated     INTEGER NOT NULL DEFAULT 0,
  gross_amount    REAL NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id),
  UNIQUE(media_id, date_key)
);
CREATE INDEX idx_media_daily_stats_date ON media_daily_stats(media_id, date_key);
```

### media_monthly_stats

월별 매체 통계.

```sql
CREATE TABLE media_monthly_stats (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  month_key       TEXT NOT NULL,               -- 2026-04
  total_participations INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  failed          INTEGER NOT NULL DEFAULT 0,
  invalidated     INTEGER NOT NULL DEFAULT 0,
  gross_amount    REAL NOT NULL DEFAULT 0,
  net_amount      REAL NOT NULL DEFAULT 0,
  settlement_id   TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id),
  UNIQUE(media_id, month_key)
);
```

### media_distributor_stats

총판별 매체 통계 (총판이 매체를 통한 참여를 추적).

```sql
CREATE TABLE media_distributor_stats (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  distributor_id  TEXT NOT NULL,
  date_key        TEXT NOT NULL,
  participations  INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  amount          REAL NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(media_id, distributor_id, date_key)
);
```

### media_notifications

매체 알림 기록.

```sql
CREATE TABLE media_notifications (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  media_id        TEXT NOT NULL,
  media_user_id   TEXT,                        -- NULL이면 전체 매체 대상
  type            TEXT NOT NULL,               -- SETTLEMENT_CONFIRMED | SETTLEMENT_PAID | ANOMALY_DETECTED | KILL_SWITCH | HEALTH_ALERT
  title           TEXT NOT NULL,
  message         TEXT NOT NULL,
  is_read         INTEGER NOT NULL DEFAULT 0,
  read_at         TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (media_id) REFERENCES media_sources(id)
);
CREATE INDEX idx_media_notifications_user ON media_notifications(media_user_id, is_read, created_at);
```

## 2. KV 키 구조

| Key Pattern | Value | TTL |
|------------|-------|-----|
| `media:status:{media_id}` | `{status, health_status, kill_switch}` | 5분 |
| `kill:{media_id}` | `true/false` | 없음 (수동 해제) |
| `media:session:{token}` | `{media_user_id, media_id, permissions}` | 세션 만료 시간 |
| `media:health:{media_id}` | `{last_check, failure_count}` | 1시간 |

## 3. 매체 포탈 API Endpoints (7개)

매체 사용자가 접근하는 API. 모든 요청에 `media_id` scope 강제.

| # | Method | Path | 설명 |
|---|--------|------|------|
| 1 | POST | `/api/media/auth/login` | 매체 포탈 로그인 |
| 2 | POST | `/api/media/auth/logout` | 로그아웃 |
| 3 | GET | `/api/media/stats/daily` | 일별 참여 통계 |
| 4 | GET | `/api/media/stats/monthly` | 월별 참여 통계 |
| 5 | GET | `/api/media/settlements` | 정산 내역 조회 |
| 6 | GET | `/api/media/settlements/:id` | 정산 상세 조회 |
| 7 | GET | `/api/media/logs/download` | 참여 로그 다운로드 (CSV/XLSX) |

### 인증

```
POST /api/media/auth/login
Body: { "email": "user@media.com", "password": "..." }
Response: { "token": "jwt-token", "user": {...}, "permissions": [...] }
```

### 일별 통계

```
GET /api/media/stats/daily?from=2026-04-01&to=2026-04-12
Headers: Authorization: Bearer {token}

Response:
{
  "data": [
    {
      "date": "2026-04-12",
      "total_participations": 150,
      "completed": 142,
      "failed": 6,
      "invalidated": 2,
      "gross_amount": 284000
    }
  ],
  "summary": {
    "total_participations": 2100,
    "completed": 1995,
    "gross_amount": 3990000
  }
}
```

## 4. HQ 매체 분석 API

본사 관리자가 사용하는 매체 관리/분석 API.

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/media-sources` | 매체 목록 |
| POST | `/api/hq/media-sources` | 매체 등록 |
| PUT | `/api/hq/media-sources/:id` | 매체 수정 |
| POST | `/api/hq/media-sources/:id/test` | 연결 테스트 |
| PUT | `/api/hq/media-sources/:id/kill-switch` | Kill-switch 토글 |
| GET | `/api/hq/media-sources/:id/stats` | 매체별 통계 |
| GET | `/api/hq/media-users` | 매체 사용자 목록 |
| POST | `/api/hq/media-users/invite` | 매체 사용자 초대 |
| GET | `/api/hq/media-settlements` | 전체 정산 목록 |
| PUT | `/api/hq/media-settlements/:id/confirm` | 정산 확인 |
| PUT | `/api/hq/media-settlements/:id/pay` | 지급 처리 |
| GET | `/api/hq/media-analytics/overview` | 매체 전체 분석 대시보드 |
| GET | `/api/hq/media-analytics/comparison` | 매체 간 비교 분석 |
| GET | `/api/hq/media-distributor-stats` | 총판별 매체 통계 |

## 5. 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| media_id scope 강제 | 매체 포탈 쿼리에 media_id WHERE 조건 필수 |
| Kill-switch ON 시 신규 차단 | 진행 중 참여는 완료 허용 |
| 정산은 월 1회 | period_month UNIQUE 제약 |
| HMAC 검증 필수 | Webhook 수신 시 서명 검증 실패 → 403 |
| Health check 5분 간격 | 5회 연속 실패 시 자동 Kill-switch |
| 크레딧 원장 불변 | media_credit_ledger는 UPDATE/DELETE 불가, INSERT만 |
