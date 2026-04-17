# Notifications 도메인

> **최종 업데이트**: 2026-04-12

## 개요

다채널(Multi-channel) 알림 시스템. 시스템 이벤트를 규칙 기반으로 매칭하여 적절한 채널로 알림을 발송하고,
확인(Ack) 및 에스컬레이션을 관리한다.

## 책임

- 6개 채널을 통한 알림 발송
- 이벤트 → 규칙 매칭 → 채널 팬아웃
- 재시도(Retry) 및 실패 처리
- Ack/Escalation 워크플로우
- 알림 템플릿 관리

## 주요 기능

### 1. 알림 채널 (6 Channels)

| # | Channel | 설명 | 용도 |
|---|---------|------|------|
| 1 | **Slack** | Slack Webhook / Bot API | 실시간 운영 알림, 봇 감지 경고 |
| 2 | **Webhook** | 커스텀 HTTP Webhook | 외부 시스템 연동, 매체 알림 |
| 3 | **Email (NCP)** | Naver Cloud Platform 이메일 | 정산 확정, 보고서, 공지 |
| 4 | **SMS** | 문자 메시지 | 긴급 알림, 인증 |
| 5 | **KakaoTalk** | 카카오톡 알림톡/친구톡 | 고객 알림, 정산 안내 |
| 6 | **Web Push** | 브라우저 Push Notification | 관리자/매체 포탈 실시간 알림 |

### 2. 이벤트 타입

#### ORDER 이벤트 (6 Types)

| 이벤트 | 설명 |
|--------|------|
| `ORDER_CREATED` | 주문 생성 |
| `ORDER_STARTED` | 주문 실행 시작 |
| `ORDER_PROGRESS` | 주문 진행률 업데이트 (25%, 50%, 75%) |
| `ORDER_COMPLETED` | 주문 완료 |
| `ORDER_CANCELLED` | 주문 취소 |
| `ORDER_ANOMALY` | 주문 이상 감지 (속도 이상, 봇 의심 등) |

#### CHARGE 이벤트 (6 Types)

| 이벤트 | 설명 |
|--------|------|
| `CHARGE_REQUESTED` | 충전 요청 |
| `CHARGE_CONFIRMED` | 충전 확인 (입금 확인) |
| `CHARGE_COMPLETED` | 충전 완료 (크레딧 반영) |
| `CHARGE_FAILED` | 충전 실패 |
| `CHARGE_REFUNDED` | 충전 환불 |
| `CHARGE_TAX_ISSUED` | 세금계산서 발행 |

### 3. Ack / Escalation 관리

알림에 대한 확인(Ack)과 미확인 시 에스컬레이션을 관리한다.

```
알림 발송 → PENDING
               │
    ┌──────────┼──────────┐
    ▼          │          ▼
  확인됨      시간 초과    무시됨
  (ACKED)    (ESCALATE)  (계속 대기)
    │          │
    ▼          ▼
  처리됨     상위 레벨
  (HANDLED)  재알림
```

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `notification_channels` | 채널 설정 (Slack URL, API Key 등) |
| `notification_rules` | 이벤트 → 채널 매핑 규칙 |
| `notification_templates` | 채널별 메시지 템플릿 |
| `notification_logs` | 발송 이력 |
| `notification_acknowledgments` | 확인(Ack) 및 처리 기록 |

## 도메인 의존성

- **← orders**: 주문 이벤트 수신
- **← charge**: 충전 이벤트 수신
- **← participation**: 봇 감지 이벤트 수신
- **← media**: 매체 이상/정산 이벤트 수신
- **← settlement**: 정산 이벤트 수신

> 거의 모든 도메인의 이벤트를 소비하는 "구독자" 도메인

## 기술 스택

- **Cloudflare Workers**: 알림 발송 로직
- **Queues**: 이벤트 수신, 재시도, Dead Letter
- **KV**: 채널 설정 캐시, Quiet hours 설정
- **D1**: 규칙, 템플릿, 로그 저장
