# Participation 데이터 구조

> **최종 업데이트**: 2026-04-12

## 1. DB 스키마 (D1)

### participation_logics

참여 로직 타입 정의 및 기본 설정.

```sql
CREATE TABLE participation_logics (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  type            TEXT NOT NULL UNIQUE,       -- DWELL_TIME, SCROLL_DEPTH, ...
  name            TEXT NOT NULL,              -- 사람이 읽을 수 있는 이름
  description     TEXT,
  category        TEXT NOT NULL DEFAULT 'BEHAVIOR', -- BEHAVIOR | IDENTITY | CONTENT | GEO
  default_config  TEXT NOT NULL DEFAULT '{}', -- JSON: 기본 파라미터
  client_module   TEXT,                       -- Client SDK 모듈 경로
  server_module   TEXT,                       -- Server 검증 모듈 경로
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### product_logics

상품별 로직 조합. 순서와 개별 파라미터를 지정.

```sql
CREATE TABLE product_logics (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT NOT NULL,
  logic_id        TEXT NOT NULL,
  step_order      INTEGER NOT NULL,           -- 실행 순서 (1, 2, 3...)
  config_override TEXT NOT NULL DEFAULT '{}', -- JSON: 기본 설정 오버라이드
  is_required     INTEGER NOT NULL DEFAULT 1, -- 필수/선택
  weight          REAL NOT NULL DEFAULT 1.0,  -- Bot score 가중치 배수
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (logic_id) REFERENCES participation_logics(id),
  UNIQUE(product_id, step_order)
);
CREATE INDEX idx_product_logics_product ON product_logics(product_id, step_order);
```

### limit_policies

제한 정책 정의. Identity vector 타입별, 기간별 제한.

```sql
CREATE TABLE limit_policies (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT,                       -- NULL이면 글로벌 정책
  identity_type   TEXT NOT NULL,              -- ip | adid | fingerprint | account | phone_hash
  period          TEXT NOT NULL,              -- daily | weekly | monthly | total
  max_count       INTEGER NOT NULL,
  cooldown_minutes INTEGER DEFAULT 0,         -- 참여 간 최소 대기 시간(분)
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_limit_policies_product ON limit_policies(product_id, identity_type, period);
```

### identity_counters

Identity vector별 참여 카운터. KV 캐시와 동기화.

```sql
CREATE TABLE identity_counters (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT NOT NULL,
  identity_type   TEXT NOT NULL,              -- ip | adid | fingerprint | account | phone_hash
  identity_value  TEXT NOT NULL,              -- 실제 값 (해시 처리됨)
  period          TEXT NOT NULL,              -- daily | weekly | monthly | total
  period_key      TEXT NOT NULL,              -- 2026-04-12 | 2026-W15 | 2026-04 | total
  count           INTEGER NOT NULL DEFAULT 0,
  last_participated_at TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(product_id, identity_type, identity_value, period, period_key)
);
CREATE INDEX idx_identity_counters_lookup ON identity_counters(identity_type, identity_value, period, period_key);
```

### suspicious_activities

의심 활동 기록. Bot detection 결과 저장.

```sql
CREATE TABLE suspicious_activities (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  participation_id TEXT,
  order_id        TEXT,
  identity_type   TEXT NOT NULL,
  identity_value  TEXT NOT NULL,
  bot_score       REAL NOT NULL,
  signals         TEXT NOT NULL DEFAULT '[]', -- JSON array: [{signal, score, detail}]
  action_taken    TEXT NOT NULL,              -- LOG | WARN | INVALIDATE | BLOCK_TEMP | BLOCK_PERM
  resolved        INTEGER NOT NULL DEFAULT 0,
  resolved_by     TEXT,
  resolved_at     TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_suspicious_identity ON suspicious_activities(identity_type, identity_value, created_at);
CREATE INDEX idx_suspicious_action ON suspicious_activities(action_taken, resolved, created_at);
```

### blacklists

차단 목록. Identity vector 기반.

```sql
CREATE TABLE blacklists (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  identity_type   TEXT NOT NULL,              -- ip | adid | fingerprint | account | phone_hash
  identity_value  TEXT NOT NULL,
  reason          TEXT NOT NULL,
  source          TEXT NOT NULL DEFAULT 'AUTO', -- AUTO | MANUAL
  expires_at      TEXT,                       -- NULL이면 영구 차단
  created_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(identity_type, identity_value)
);
CREATE INDEX idx_blacklists_lookup ON blacklists(identity_type, identity_value, expires_at);
```

### logic_verification_events

각 로직 스텝별 검증 이벤트 기록.

```sql
CREATE TABLE logic_verification_events (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  participation_id TEXT NOT NULL,
  logic_id        TEXT NOT NULL,
  step_order      INTEGER NOT NULL,
  client_data     TEXT NOT NULL DEFAULT '{}', -- JSON: 클라이언트 수집 데이터
  server_result   TEXT NOT NULL DEFAULT '{}', -- JSON: 서버 검증 결과
  status          TEXT NOT NULL,              -- PASSED | FAILED | SKIPPED
  duration_ms     INTEGER,                   -- 스텝 소요 시간
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_logic_events_participation ON logic_verification_events(participation_id, step_order);
```

### time_distribution_policies

시간 분포 제어 정책.

```sql
CREATE TABLE time_distribution_policies (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  order_id        TEXT NOT NULL,
  profile         TEXT NOT NULL DEFAULT 'NATURAL_KR', -- NATURAL_KR | FLAT | CUSTOM
  hourly_weights  TEXT NOT NULL DEFAULT '{}', -- JSON: {"00": 2, "01": 2, ..., "20": 25}
  hard_cap_ratio  REAL NOT NULL DEFAULT 1.5,  -- 버킷 할당량 대비 최대 배수
  rate_per_minute REAL DEFAULT NULL,          -- NULL이면 자동 계산
  warmup_hours    INTEGER NOT NULL DEFAULT 1,
  warmup_start_ratio REAL NOT NULL DEFAULT 0.5,
  carryover_ratio REAL NOT NULL DEFAULT 0.2,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
```

## 2. 집계 테이블

### participation_hourly_stats

```sql
CREATE TABLE participation_hourly_stats (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT NOT NULL,
  order_id        TEXT,
  hour_key        TEXT NOT NULL,              -- 2026-04-12T14
  total_attempts  INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  failed          INTEGER NOT NULL DEFAULT 0,
  invalidated     INTEGER NOT NULL DEFAULT 0,
  blocked         INTEGER NOT NULL DEFAULT 0,
  avg_bot_score   REAL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(product_id, order_id, hour_key)
);
```

### participation_daily_stats

```sql
CREATE TABLE participation_daily_stats (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT NOT NULL,
  order_id        TEXT,
  date_key        TEXT NOT NULL,              -- 2026-04-12
  total_attempts  INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  failed          INTEGER NOT NULL DEFAULT 0,
  invalidated     INTEGER NOT NULL DEFAULT 0,
  blocked         INTEGER NOT NULL DEFAULT 0,
  unique_ips      INTEGER DEFAULT 0,
  unique_fingerprints INTEGER DEFAULT 0,
  avg_bot_score   REAL DEFAULT 0,
  avg_dwell_time_ms INTEGER DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(product_id, order_id, date_key)
);
```

### participation_weekly_stats / participation_monthly_stats

동일 구조, `period_key` 형식만 다름 (`2026-W15` / `2026-04`).

## 3. KV 키 구조

| Key Pattern | Value | TTL |
|------------|-------|-----|
| `ic:{product_id}:{identity_type}:{identity_value}:{period_key}` | `{count, last_at}` | period 종료 + 1일 |
| `bl:{identity_type}:{identity_value}` | `{reason, expires_at}` | expires_at 또는 영구 |
| `td:{order_id}:{hour_key}` | `{allocated, used, carryover}` | 48시간 |
| `bot_detection_config` | `{signal_weights, thresholds}` | 없음 (수동 갱신) |

## 4. App API Endpoints

### 참여 시작

```
POST /api/v1/participations/start
```

**Request Body:**
```json
{
  "order_id": "uuid",
  "product_id": "uuid",
  "identity": {
    "fingerprint": "hash",
    "adid": "optional",
    "phone_hash": "optional"
  },
  "device_info": {
    "user_agent": "...",
    "screen": "1920x1080",
    "timezone": "Asia/Seoul",
    "language": "ko-KR"
  }
}
```

**Response (200):**
```json
{
  "participation_id": "uuid",
  "steps": [
    {"step_order": 1, "type": "DWELL_TIME", "config": {"min_seconds": 30}},
    {"step_order": 2, "type": "SCROLL_DEPTH", "config": {"min_percent": 80}}
  ],
  "session_token": "jwt-token"
}
```

### 스텝 제출

```
POST /api/v1/participations/:id/step
```

**Request Body:**
```json
{
  "step_order": 1,
  "client_data": {
    "dwell_time_ms": 32450,
    "timestamps": [1681234567890, 1681234600340],
    "mouse_points": [[100, 200, 1681234567900], [150, 250, 1681234568000]]
  },
  "session_token": "jwt-token"
}
```

**Response (200):**
```json
{
  "step_order": 1,
  "status": "PASSED",
  "next_step": 2
}
```

### 참여 완료

```
POST /api/v1/participations/:id/complete
```

**Request Body:**
```json
{
  "session_token": "jwt-token",
  "final_data": {
    "total_dwell_time_ms": 65000,
    "page_visible_ratio": 0.95
  }
}
```

**Response (200):**
```json
{
  "status": "COMPLETED",
  "participation_id": "uuid"
}
```

### Beacon (비동기 시그널)

```
POST /api/v1/participations/:id/beacon
```

> `navigator.sendBeacon` 호환. 페이지 이탈 시 마지막 데이터 전송.

**Request Body:**
```json
{
  "session_token": "jwt-token",
  "signals": {
    "final_scroll_depth": 92,
    "total_clicks": 5,
    "exit_type": "NAVIGATION"
  }
}
```

**Response:** `204 No Content`

## 5. HQ (본사 관리) API Endpoints

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/participation-logics` | 로직 타입 목록 |
| PUT | `/api/hq/participation-logics/:id` | 로직 설정 수정 |
| GET | `/api/hq/products/:id/logics` | 상품별 로직 조합 조회 |
| PUT | `/api/hq/products/:id/logics` | 상품별 로직 조합 수정 |
| GET | `/api/hq/limit-policies` | 제한 정책 목록 |
| POST | `/api/hq/limit-policies` | 제한 정책 생성 |
| PUT | `/api/hq/limit-policies/:id` | 제한 정책 수정 |
| GET | `/api/hq/blacklists` | 차단 목록 조회 |
| POST | `/api/hq/blacklists` | 차단 등록 |
| DELETE | `/api/hq/blacklists/:id` | 차단 해제 |
| GET | `/api/hq/suspicious-activities` | 의심 활동 목록 |
| PUT | `/api/hq/suspicious-activities/:id/resolve` | 의심 활동 해결 처리 |
| GET | `/api/hq/participation-stats` | 참여 통계 (hourly/daily/weekly/monthly) |
| GET | `/api/hq/bot-detection/config` | 봇 감지 설정 조회 |
| PUT | `/api/hq/bot-detection/config` | 봇 감지 설정 수정 |
| GET | `/api/hq/time-distribution/:order_id` | 시간 분포 정책 조회 |
| PUT | `/api/hq/time-distribution/:order_id` | 시간 분포 정책 수정 |

## 6. 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| Logic chain은 최소 1개 | 상품에 로직이 0개면 참여 불가 |
| step_order는 연속 | 1, 2, 3 순서, 건너뛰기 불가 |
| Identity vector 최소 1개 | fingerprint는 필수 |
| Bot score 임계값 변경 시 기존 참여 재평가 불가 | 향후 참여에만 적용 |
| Blacklist 만료 확인은 KV TTL 기반 | D1 동기화는 Queue로 비동기 |
| Time distribution은 order 단위 | 상품이 아닌 주문별 설정 |
