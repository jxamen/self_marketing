# Notifications 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 전체 알림 플로우

```
이벤트 발생 (다른 도메인)
       │
       ▼
┌──────────────────┐
│ 1. Event 수신     │  ← Queue consumer
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 2. Rule 매칭      │  ← notification_rules 조회
└──────┬───────────┘    event_type + 조건 매칭
       │
       ├─ 매칭 규칙 없음 → 로그만 기록, 종료
       │
       ▼ (매칭된 규칙들)
┌──────────────────┐
│ 3. Channel 팬아웃  │  ← 규칙별 지정 채널로 분배
└──────┬───────────┘
       │
       ▼ (채널별 병렬 처리)
┌──────────────────┐
│ 4. Template 렌더링 │  ← 채널별 템플릿 + 이벤트 데이터
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 5. Quiet Hours    │  ← 현재 시간이 조용한 시간대인지 확인
│    확인           │
└──────┬───────────┘
       │
       ├─ Quiet hours 해당 + 긴급 아님 → 지연 큐 적재
       │
       ▼ (발송 가능)
┌──────────────────┐
│ 6. 채널별 발송     │  ← Slack API / NCP Email / SMS / etc.
└──────┬───────────┘
       │
       ├─ 성공 → notification_logs 기록 (status: SENT)
       │
       └─ 실패 → Retry 로직 진입
```

## 2. Rule 매칭 상세

```
Input: event = { type: "ORDER_ANOMALY", data: { order_id, severity, ... } }

  notification_rules 조회:
  ┌─────────────────────────────────────────────────────┐
  │ WHERE event_type = 'ORDER_ANOMALY'                  │
  │   AND is_active = 1                                 │
  │   AND (condition IS NULL                            │
  │        OR evaluate(condition, event.data) = true)   │
  └─────────────────────────────────────────────────────┘

  condition 예시:
  {
    "severity": { "$gte": "HIGH" },
    "distributor_id": { "$in": ["dist_001", "dist_002"] }
  }

  매칭 결과: [rule_1(→Slack), rule_2(→Email), rule_3(→SMS)]
```

### 규칙 우선순위

| 우선순위 | 설명 |
|---------|------|
| `CRITICAL` | 즉시 발송, Quiet hours 무시, Ack 필수 |
| `HIGH` | 즉시 발송, Quiet hours 준수 |
| `MEDIUM` | 배치 발송 가능 (5분 단위 묶음) |
| `LOW` | 배치 발송 (30분 단위 묶음) |

## 3. 채널별 발송 + Retry

### Retry 정책 (Exponential Backoff)

```
1차 시도 (즉시)
    │
    ├─ 성공 → 완료
    │
    └─ 실패 → 대기 30초
               │
               ▼
            2차 시도
               │
               ├─ 성공 → 완료
               │
               └─ 실패 → 대기 60초
                          │
                          ▼
                       3차 시도
                          │
                          ├─ 성공 → 완료
                          │
                          └─ 실패 → 대기 120초
                                     │
                                     ▼
                                  4차 시도
                                     │
                                     ├─ 성공 → 완료
                                     │
                                     └─ 실패 → 대기 240초
                                                │
                                                ▼
                                             5차 시도 (최종)
                                                │
                                                ├─ 성공 → 완료
                                                │
                                                └─ 실패 → Dead Letter Queue
```

| 시도 | 대기 시간 | 누적 시간 |
|------|----------|----------|
| 1차 | 즉시 | 0초 |
| 2차 | 30초 | 30초 |
| 3차 | 60초 | 1분 30초 |
| 4차 | 120초 | 3분 30초 |
| 5차 | 240초 | 7분 30초 |

### 채널별 발송 방식

| Channel | 발송 방법 | 타임아웃 |
|---------|----------|---------|
| Slack | Webhook POST / Bot API | 10초 |
| Webhook | HTTP POST + HMAC 서명 | 15초 |
| Email (NCP) | NCP MAIL API | 30초 |
| SMS | SMS API (예: NCP, CoolSMS) | 10초 |
| KakaoTalk | 알림톡 API (비즈엠 등) | 15초 |
| Web Push | Web Push Protocol (VAPID) | 10초 |

## 4. Ack / Escalation 플로우

### 상태 전이

```
알림 발송
    │
    ▼
 PENDING ──── 사용자 확인 ────→ ACKED ──── 처리 완료 ────→ HANDLED
    │                                          │
    │                                          └── notes 기록
    │
    └──── N분 경과 (ack_timeout) ────→ ESCALATED
                                          │
                                          ▼
                                    상위 레벨 재알림
                                          │
                                          ▼
                                    PENDING (새 알림)
                                          │
                                          └── 반복 (최대 3단계)
```

### Escalation 단계

| 단계 | 대상 | 대기 시간 (기본값) |
|------|------|------------------|
| Level 1 | 담당자 (규칙에 지정된 사용자) | N/A (최초 알림) |
| Level 2 | 팀장 / 상위 관리자 | 15분 미확인 시 |
| Level 3 | 총괄 관리자 / 대표 | 30분 미확인 시 |

### Ack 처리 예시

```
1. Slack 알림 도착 (버튼 포함)
   ┌─────────────────────────────────────┐
   │ [ORDER_ANOMALY] 주문 #1234 이상 감지  │
   │ 봇 스코어: 85 / 임시 차단 처리됨       │
   │                                     │
   │ [확인] [처리 완료] [무시]              │
   └─────────────────────────────────────┘

2. 사용자가 [확인] 클릭
   → POST /api/hq/notifications/:id/ack
   → status: PENDING → ACKED

3. 사용자가 [처리 완료] 클릭 + 메모 입력
   → POST /api/hq/notifications/:id/handle
   → status: ACKED → HANDLED
   → notes: "확인 결과 정상 사용자, 차단 해제 처리"
```

## 5. Quiet Hours 정책

특정 시간대에 긴급하지 않은 알림 발송을 제한한다.

```
┌──────────────────────────────────────┐
│           Quiet Hours 설정            │
│                                      │
│  시작: 22:00 (KST)                   │
│  종료: 08:00 (KST)                   │
│  적용 채널: SMS, KakaoTalk           │
│  예외: CRITICAL 우선순위              │
│                                      │
│  22:00 ═══════════════════ 08:00     │
│        ░░░░ Quiet ░░░░░░░░          │
└──────────────────────────────────────┘
```

### Quiet Hours 동작

| 상황 | 동작 |
|------|------|
| Quiet hours + CRITICAL | 즉시 발송 |
| Quiet hours + HIGH/MEDIUM/LOW | 지연 큐 적재 → 08:00 일괄 발송 |
| Quiet hours 외 | 정상 발송 |

## 6. Dead Letter Queue

5회 재시도 후에도 실패한 알림 처리.

```
5회 실패
    │
    ▼
┌──────────────────┐
│ Dead Letter Queue │
│ (DLQ)            │
└──────┬───────────┘
       │
       ├─→ notification_logs.status = 'FAILED'
       ├─→ failure_reason 기록
       ├─→ 관리자에게 DLQ 알림 발송 (다른 채널로)
       └─→ 수동 재시도 가능 (HQ API)
```

### DLQ 모니터링

```
매 시간 Cron:
  SELECT COUNT(*) FROM notification_logs
  WHERE status = 'FAILED'
    AND created_at > datetime('now', '-1 hour')

  → 10건 이상 → 관리자 Slack 알림
  → 50건 이상 → CRITICAL 에스컬레이션
```

## 7. 배치 알림 (Batching)

MEDIUM/LOW 우선순위 알림은 일정 간격으로 묶어서 발송한다.

```
MEDIUM 알림 3건 (5분 내 발생)
    │
    ▼
┌──────────────────────────────┐
│ 배치 묶음                      │
│                              │
│ [ORDER_PROGRESS] 주문 5건 진행  │
│ - #1234: 50% 완료             │
│ - #1235: 75% 완료             │
│ - #1236: 25% 완료             │
│                              │
│ 상세: 관리자 페이지에서 확인     │
└──────────────────────────────┘
```
