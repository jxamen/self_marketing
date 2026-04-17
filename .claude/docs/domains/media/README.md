# Media 도메인

> **최종 업데이트**: 2026-04-12

## 개요

매체(Media) 연동 어댑터 시스템과 매체 포탈을 담당하는 도메인.
외부 매체 소스로부터 미션을 가져오거나(Pull), 자체 미션을 매체에 내보내는(Push) 양방향 연동을 제공한다.
매체 사용자에게는 간소화된 조회 전용 포탈을 제공한다.

## 책임

- MediaAdapter 인터페이스 기반 매체 연동
- Pull/Push 양방향 모드 지원
- 매체 포탈: 참여 현황, 정산 금액 조회
- 매체별 데이터 격리 (media_id scope)
- 매체 정산 및 크레딧 관리

## 주요 기능

### 1. MediaAdapter Interface

모든 매체 연동은 통일된 인터페이스를 통해 이루어진다.

```typescript
interface MediaAdapter {
  // 매체로부터 미션 목록을 가져옴 (Pull 모드)
  fetchMissions(params: FetchParams): Promise<Mission[]>;

  // 매체에 슬롯(참여 기회)을 예약 (Push 모드)
  reserveSlot(mission: Mission, slot: SlotInfo): Promise<ReservationResult>;

  // 참여 완료를 매체에 보고
  reportCompletion(participationId: string, result: CompletionData): Promise<void>;

  // 매체 측에서 참여 결과를 검증
  verify(participationId: string): Promise<VerificationResult>;
}
```

### 2. Pull / Push 모드

| 모드 | 설명 | 데이터 흐름 |
|------|------|------------|
| **Pull** | 매체에서 미션을 가져옴 | 매체 API → fetchMissions → 내부 변환 → 상품 등록 |
| **Push** | 자체 미션을 매체에 전달 | 상품 → reserveSlot → 매체 API → 참여 → reportCompletion |

```
Pull 모드:
  매체 API ──fetchMissions──→ [MediaAdapter] ──→ 내부 상품

Push 모드:
  내부 상품 ──reserveSlot──→ [MediaAdapter] ──→ 매체 API
                                                    │
  완료 보고 ←──reportCompletion──────────────────────┘
```

### 3. 매체 포탈

매체 사용자(media_users)에게 제공되는 간소화된 조회 전용 인터페이스.

| 기능 | 설명 |
|------|------|
| 일별 참여 현황 | 금일/어제/최근 7일/30일 참여 건수 및 금액 |
| 월별 정산 금액 | 월 단위 정산 내역, 상태(대기/확정/지급완료) |
| 로그 다운로드 | 참여 로그 CSV/XLSX 다운로드 |
| 알림 수신 | 정산 확정, 이상 감지 등 알림 |

> **격리 원칙**: 모든 쿼리에 `media_id` scope가 강제 적용됨. 매체 사용자는 자신의 매체 데이터만 조회 가능.

### 4. Kill-Switch

매체별 긴급 중단 기능. 이상 징후 감지 시 즉시 연동을 중지한다.

```
정상 운영 → 이상 감지 → Kill-Switch ON → 모든 API 호출 차단
                                        → 진행 중 참여 완료 허용
                                        → 신규 참여 차단
         → 원인 해결 → Kill-Switch OFF → 정상 운영 복귀
```

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `media_sources` | 매체 소스 정의 (어댑터 타입, 인증 정보, 상태) |
| `media_users` | 매체 포탈 사용자 |
| `media_sessions` | 매체 사용자 세션 |
| `media_settlements` | 매체 정산 내역 |
| `media_daily_stats` | 일별 매체 통계 |
| `media_monthly_stats` | 월별 매체 통계 |

## 도메인 의존성

- **← products**: 매체 미션 → 내부 상품 변환
- **← participation**: 매체 경유 참여 기록
- **→ settlement**: 매체 정산 데이터 제공
- **→ notifications**: 정산 확정, 이상 감지 알림

## 기술 스택

- **Cloudflare Workers**: 매체 API 프록시, 포탈 API
- **D1**: 매체 설정, 사용자, 정산 데이터
- **KV**: 매체 상태 캐시, Kill-switch 플래그
- **Queues**: Webhook 수신/발신, 비동기 동기화
- **R2**: 로그 파일 다운로드 저장
