# Participation 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 참여 시도 전체 플로우

```
사용자 참여 시작
       │
       ▼
┌──────────────────┐
│ EligibilityCheck │  ← Identity vector 조회
│ (자격 검증)       │  ← limit_policies 확인
└──────┬───────────┘  ← blacklists 확인
       │
       ▼ (통과)
┌──────────────────┐
│   BotDetector    │  ← 12개 시그널 수집
│ (봇 감지 스코어링) │  ← 누적 스코어 계산
└──────┬───────────┘
       │
       ▼ (스코어 < 임계값)
┌──────────────────┐
│ Logic Chain 실행  │  ← product_logics 순서대로
│ (로직 체인)       │  ← 각 스텝 dual validation
└──────┬───────────┘
       │
       ▼ (모든 스텝 통과)
┌──────────────────┐
│   Result 기록     │  ← participation_logs 저장
│ (결과 저장)       │  ← identity_counters 증가
└──────────────────┘
```

## 2. EligibilityCheck (자격 검증)

```
Input: user_identity (ip, adid, fingerprint, account, phone_hash)
       product_id, order_id

  1. Blacklist 조회
     ├─ HIT  → REJECT (reason: BLACKLISTED)
     └─ MISS → continue

  2. Identity Counter 조회 (KV 캐시 우선)
     ├─ daily_limit 초과   → REJECT (reason: DAILY_LIMIT)
     ├─ weekly_limit 초과  → REJECT (reason: WEEKLY_LIMIT)
     ├─ monthly_limit 초과 → REJECT (reason: MONTHLY_LIMIT)
     ├─ total_limit 초과   → REJECT (reason: TOTAL_LIMIT)
     └─ 모두 통과          → continue

  3. Time Distribution 확인
     ├─ 현재 시간대 버킷 초과 → REJECT (reason: TIME_BUCKET_FULL)
     ├─ 분당 Rate 초과       → REJECT (reason: RATE_LIMITED)
     └─ 통과                → ELIGIBLE
```

## 3. Logic Chain 실행

각 로직 스텝은 Client 수집 → Server 검증의 이중 구조를 따른다.

```
┌─────────────────────────────────────────────────────┐
│                    Logic Chain                       │
│                                                     │
│  Step 1          Step 2          Step 3      ...    │
│  ┌──────┐       ┌──────┐       ┌──────┐            │
│  │Client│──OK──→│Client│──OK──→│Client│──OK──→ ... │
│  │Verify│       │Verify│       │Verify│             │
│  └──┬───┘       └──┬───┘       └──┬───┘            │
│     │               │               │               │
│     ▼               ▼               ▼               │
│  ┌──────┐       ┌──────┐       ┌──────┐            │
│  │Server│       │Server│       │Server│             │
│  │Verify│       │Verify│       │Verify│             │
│  └──────┘       └──────┘       └──────┘            │
│                                                     │
│  어느 스텝이든 실패 → 전체 FAIL + 시그널 기록          │
└─────────────────────────────────────────────────────┘
```

### 스텝별 검증 예시

| Logic Type | Client 수집 | Server 검증 |
|-----------|------------|------------|
| `DWELL_TIME` | `performance.now()` 기반 체류시간 | 서버 타임스탬프 차이 비교, 허용 오차 ±3초 |
| `SCROLL_DEPTH` | `IntersectionObserver` 도달 이벤트 | 이벤트 시퀀스 타이밍 검증 |
| `CLICK_REQUIRED` | 클릭 좌표 + 타임스탬프 수집 | 좌표 범위 + 타이밍 자연스러움 |
| `SEARCH_AND_CLICK` | 검색어 입력 + 결과 클릭 기록 | referrer 검증 + 시간 순서 |
| `MOUSE_BEHAVIOR` | `mousemove` 좌표 배열 수집 | Bezier 곡선 적합도, 속도 분산 |
| `QUIZ_ANSWER` | 사용자 입력값 | 정답 해시 비교 |

## 4. Bot Detection 스코어링

### 스코어 등급 및 액션

| 스코어 범위 | 등급 | 액션 |
|------------|------|------|
| 0 ~ 19 | `LOG` | 로그만 기록, 참여 허용 |
| 20 ~ 49 | `WARN` | 경고 기록, 참여 허용 + 모니터링 강화 |
| 50 ~ 79 | `INVALIDATE` | 참여 무효화, suspicious_activities 기록 |
| 80 ~ 99 | `BLOCK_TEMP` | 임시 차단 (24시간), 알림 발송 |
| 100+ | `BLOCK_PERM` | 영구 차단 → blacklists 등록, 알림 발송 |

### 시그널별 가중치 (기본값)

| Signal | 가중치 | 설명 |
|--------|-------|------|
| `TIMING_ANOMALY` | 15 | 단독으로는 낮지만 다른 시그널과 합산 |
| `LINEAR_MOUSE` | 20 | 봇 확률 높음 |
| `HEADLESS_DETECTED` | 40 | 거의 확실한 봇 |
| `WEBDRIVER_FLAG` | 50 | 매우 높은 봇 확률 |
| `FINGERPRINT_MISMATCH` | 25 | 중간 수준 의심 |
| `MULTI_IDENTITY` | 30 | 다중 계정 의심 |
| `GEO_IMPOSSIBLE` | 35 | VPN/프록시 가능성 |
| `AUTOMATION_TOOL` | 50 | 자동화 도구 확정 |

> 가중치는 `bot_detection_config` KV에서 동적으로 조정 가능

## 5. Time Distribution (시간 분포 제어)

### Natural-KR Profile (한국 자연 분포)

07시~23시 시간대에 가중치를 부여하여 자연스러운 참여 분포를 생성한다.

```
시간  │ 가중치 (%)
──────┼───────────
00-06 │  ░░  2% (심야 - 최소)
07-08 │  ██░  5% (기상)
09-11 │  █████  12% (오전 피크)
12-13 │  ████  10% (점심)
14-17 │  ██████  15% (오후)
18-19 │  █████████  18% (퇴근 피크)
20-22 │  ████████████  25% (저녁 피크)
23    │  ███  8% (취침 전)
```

### 분포 제어 정책

| 정책 | 설명 | 기본값 |
|------|------|--------|
| Hard Cap per Bucket | 시간대 버킷별 최대 참여 수 | 전체의 150% |
| Rate Cap per Minute | 분당 최대 참여 수 | 버킷 할당량 / 60 * 2 |
| Warmup | 주문 시작 후 점진적 증가 | 첫 1시간 50% → 100% |
| Carryover | 미달성 버킷의 잔여를 다음 버킷으로 이월 | 최대 20% |

### Warmup 곡선

```
참여량
  │
  │                          ─────────── 100%
  │                    ─────
  │              ─────
  │        ─────
  │  ─────  50%
  │──
  └────────────────────────────────── 시간
  0h    1h    2h    3h    4h
  (주문 시작)
```

## 6. 참여 완료 후 처리

```
참여 완료
   │
   ├─→ participation_logs INSERT (D1)
   ├─→ identity_counters INCREMENT (KV + D1)
   ├─→ time_distribution_buckets UPDATE (KV)
   ├─→ order 진행률 업데이트 (Queue → Orders 도메인)
   └─→ 봇 스코어 > WARN 시 suspicious_activities INSERT
```

## 7. 상태 전이

```
INITIATED → IN_PROGRESS → COMPLETED
                │              │
                ▼              ▼
            FAILED        INVALIDATED
                              │
                              ▼
                         BLOCKED (blacklist 등록 시)
```

| 상태 | 설명 |
|------|------|
| `INITIATED` | 참여 시작, EligibilityCheck 통과 |
| `IN_PROGRESS` | Logic chain 실행 중 |
| `COMPLETED` | 모든 로직 통과, 정상 완료 |
| `FAILED` | 로직 검증 실패 |
| `INVALIDATED` | 사후 봇 감지로 무효화 |
| `BLOCKED` | 차단된 Identity로 인한 거부 |
