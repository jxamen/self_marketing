# Notifications 데이터 구조

> **최종 업데이트**: 2026-04-12

## 1. DB 스키마 (D1)

### notification_channels

알림 채널 설정. 각 채널의 인증 정보와 설정을 저장.

```sql
CREATE TABLE notification_channels (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  type            TEXT NOT NULL,               -- SLACK | WEBHOOK | EMAIL | SMS | KAKAO | WEB_PUSH
  name            TEXT NOT NULL,               -- 채널 식별 이름 (예: "운영팀 Slack")
  config          TEXT NOT NULL DEFAULT '{}',  -- JSON: 채널별 설정
  -- Slack:     { "webhook_url": "...", "channel": "#alerts", "bot_token": "..." }
  -- Webhook:   { "url": "...", "hmac_secret": "...", "headers": {} }
  -- Email:     { "ncp_api_key": "...", "sender": "no-reply@example.com" }
  -- SMS:       { "api_key": "...", "sender_number": "02-1234-5678" }
  -- Kakao:     { "sender_key": "...", "template_code": "..." }
  -- Web Push:  { "vapid_public": "...", "vapid_private": "..." }
  is_active       INTEGER NOT NULL DEFAULT 1,
  timeout_ms      INTEGER NOT NULL DEFAULT 10000,
  created_by      TEXT,
  updated_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### notification_rules

이벤트 → 채널 매핑 규칙.

```sql
CREATE TABLE notification_rules (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  name            TEXT NOT NULL,               -- 규칙 이름
  event_type      TEXT NOT NULL,               -- ORDER_CREATED | ORDER_ANOMALY | CHARGE_REQUESTED | ...
  condition       TEXT,                        -- JSON: 조건식 (NULL이면 무조건 매칭)
  -- 예: { "severity": { "$gte": "HIGH" }, "distributor_id": { "$in": ["d1"] } }
  channel_id      TEXT NOT NULL,               -- 발송할 채널
  template_id     TEXT,                        -- 사용할 템플릿 (NULL이면 기본 템플릿)
  priority        TEXT NOT NULL DEFAULT 'MEDIUM', -- CRITICAL | HIGH | MEDIUM | LOW
  require_ack     INTEGER NOT NULL DEFAULT 0,  -- Ack 필요 여부
  ack_timeout_min INTEGER DEFAULT 15,          -- Ack 대기 시간 (분)
  escalation_channel_id TEXT,                  -- 에스컬레이션 시 사용할 채널
  escalation_levels INTEGER NOT NULL DEFAULT 2, -- 최대 에스컬레이션 단계
  recipients      TEXT NOT NULL DEFAULT '[]',  -- JSON array: 수신자 목록
  -- [{ "type": "user", "id": "user_001" }, { "type": "role", "role": "ADMIN" }]
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_by      TEXT,
  updated_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (channel_id) REFERENCES notification_channels(id),
  FOREIGN KEY (template_id) REFERENCES notification_templates(id)
);
CREATE INDEX idx_notification_rules_event ON notification_rules(event_type, is_active);
```

### notification_templates

채널별 메시지 템플릿. Mustache/Handlebars 문법 지원.

```sql
CREATE TABLE notification_templates (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  name            TEXT NOT NULL,
  channel_type    TEXT NOT NULL,               -- SLACK | WEBHOOK | EMAIL | SMS | KAKAO | WEB_PUSH
  event_type      TEXT NOT NULL,               -- 이벤트 타입
  subject         TEXT,                        -- 제목 (Email, KakaoTalk)
  body            TEXT NOT NULL,               -- 본문 템플릿
  -- Slack:     Slack Block Kit JSON
  -- Email:     HTML 템플릿
  -- SMS:       텍스트 (80자 제한)
  -- Kakao:     알림톡 템플릿 코드 기반
  -- Web Push:  { "title": "...", "body": "...", "icon": "..." }
  variables       TEXT NOT NULL DEFAULT '[]',  -- JSON: 사용 가능한 변수 목록
  -- ["order_id", "order_status", "amount", "distributor_name"]
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_by      TEXT,
  updated_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_notification_templates_lookup ON notification_templates(channel_type, event_type, is_active);
```

### notification_logs

알림 발송 이력.

```sql
CREATE TABLE notification_logs (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  rule_id         TEXT NOT NULL,
  channel_id      TEXT NOT NULL,
  template_id     TEXT,
  event_type      TEXT NOT NULL,
  event_data      TEXT NOT NULL DEFAULT '{}',  -- JSON: 원본 이벤트 데이터
  recipient       TEXT NOT NULL,               -- 수신자 정보
  rendered_message TEXT,                       -- 렌더링된 최종 메시지
  status          TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | SENT | FAILED | DEFERRED
  attempts        INTEGER NOT NULL DEFAULT 0,
  max_attempts    INTEGER NOT NULL DEFAULT 5,
  last_attempt_at TEXT,
  next_retry_at   TEXT,                        -- 다음 재시도 예정 시간
  failure_reason  TEXT,
  sent_at         TEXT,
  deferred_until  TEXT,                        -- Quiet hours로 지연된 경우
  batch_id        TEXT,                        -- 배치 묶음 ID (배치 발송 시)
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (rule_id) REFERENCES notification_rules(id),
  FOREIGN KEY (channel_id) REFERENCES notification_channels(id)
);
CREATE INDEX idx_notification_logs_status ON notification_logs(status, next_retry_at);
CREATE INDEX idx_notification_logs_event ON notification_logs(event_type, created_at);
CREATE INDEX idx_notification_logs_batch ON notification_logs(batch_id);
```

### notification_acknowledgments

알림 확인(Ack) 및 처리 기록.

```sql
CREATE TABLE notification_acknowledgments (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  notification_log_id TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | ACKED | HANDLED | ESCALATED
  acked_by        TEXT,                        -- 확인한 사용자 ID
  acked_at        TEXT,
  handled_by      TEXT,                        -- 처리한 사용자 ID
  handled_at      TEXT,
  notes           TEXT,                        -- 처리 메모
  escalation_level INTEGER NOT NULL DEFAULT 1, -- 현재 에스컬레이션 레벨
  escalated_at    TEXT,
  escalation_log_id TEXT,                      -- 에스컬레이션으로 생성된 새 알림 ID
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (notification_log_id) REFERENCES notification_logs(id)
);
CREATE INDEX idx_notification_acks_status ON notification_acknowledgments(status, created_at);
CREATE INDEX idx_notification_acks_log ON notification_acknowledgments(notification_log_id);
```

## 2. KV 키 구조

| Key Pattern | Value | TTL |
|------------|-------|-----|
| `notif:channel:{channel_id}` | `{type, config, is_active}` | 5분 |
| `notif:quiet_hours` | `{start: "22:00", end: "08:00", channels: [...]}` | 없음 |
| `notif:batch:{priority}:{window}` | `[pending_event_ids]` | 30분 |
| `notif:dlq:count:{hour}` | `{count}` | 2시간 |

## 3. HQ API Endpoints

### Channel 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/notification-channels` | 채널 목록 |
| POST | `/api/hq/notification-channels` | 채널 생성 |
| PUT | `/api/hq/notification-channels/:id` | 채널 수정 |
| DELETE | `/api/hq/notification-channels/:id` | 채널 삭제 (소프트) |
| POST | `/api/hq/notification-channels/:id/test` | 채널 테스트 발송 |

### Rule 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/notification-rules` | 규칙 목록 |
| POST | `/api/hq/notification-rules` | 규칙 생성 |
| PUT | `/api/hq/notification-rules/:id` | 규칙 수정 |
| DELETE | `/api/hq/notification-rules/:id` | 규칙 삭제 (소프트) |

### Template 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/notification-templates` | 템플릿 목록 |
| POST | `/api/hq/notification-templates` | 템플릿 생성 |
| PUT | `/api/hq/notification-templates/:id` | 템플릿 수정 |
| DELETE | `/api/hq/notification-templates/:id` | 템플릿 삭제 (소프트) |
| POST | `/api/hq/notification-templates/:id/preview` | 템플릿 미리보기 (변수 대입) |

### Log 조회

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/notification-logs` | 발송 로그 목록 (필터: event_type, status, date range) |
| GET | `/api/hq/notification-logs/:id` | 발송 로그 상세 |
| POST | `/api/hq/notification-logs/:id/retry` | 실패 알림 수동 재시도 |
| GET | `/api/hq/notification-logs/dlq` | Dead Letter Queue 조회 |

### Ack / Handle

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/hq/notifications/:id/ack` | 알림 확인 (Ack) |
| POST | `/api/hq/notifications/:id/handle` | 알림 처리 완료 |
| GET | `/api/hq/notifications/pending-acks` | 미확인 알림 목록 |

### 설정

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/notification-settings/quiet-hours` | Quiet hours 설정 조회 |
| PUT | `/api/hq/notification-settings/quiet-hours` | Quiet hours 설정 수정 |

## 4. Queue 메시지 구조

### 이벤트 수신 메시지

```json
{
  "type": "NOTIFICATION_EVENT",
  "event_type": "ORDER_ANOMALY",
  "event_id": "evt_uuid",
  "timestamp": "2026-04-12T14:30:00Z",
  "data": {
    "order_id": "ord_uuid",
    "severity": "HIGH",
    "bot_score": 85,
    "action_taken": "BLOCK_TEMP",
    "distributor_id": "dist_uuid",
    "distributor_name": "테스트 총판"
  },
  "source_domain": "participation"
}
```

### 재시도 메시지

```json
{
  "type": "NOTIFICATION_RETRY",
  "notification_log_id": "log_uuid",
  "attempt": 3,
  "channel_id": "ch_uuid",
  "rendered_message": "...",
  "recipient": "..."
}
```

## 5. 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| 채널 비활성 시 스킵 | is_active = 0인 채널은 발송하지 않음 |
| CRITICAL은 Quiet hours 무시 | priority = CRITICAL이면 항상 즉시 발송 |
| Ack 미필요 규칙은 acknowledgment 미생성 | require_ack = 0이면 ack 레코드 없음 |
| DLQ 10건/시간 초과 시 CRITICAL 알림 | DLQ 모니터링 자동 에스컬레이션 |
| 배치 묶음은 같은 event_type만 | 서로 다른 이벤트 타입은 별도 배치 |
| 템플릿 변수 누락 시 빈 문자열 | 렌더링 실패 방지 |
| 에스컬레이션 최대 3단계 | 3단계 이후에도 미확인 시 DLQ 처리 |
