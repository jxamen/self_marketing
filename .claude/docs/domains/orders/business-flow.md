# Orders 도메인 — 비즈니스 플로우

> **최종 업데이트**: 2026-04-16

## 0B. 2026-04-16 — 상품-주문-매체-미션-참여-정산 E2E 흐름

1. **주문 생성** → `product_media_mappings.weight` 기반으로 매체별 세부 주문서(`order_media_allocations`) 자동 생성. 주문 수량이 weight% 비율로 쪼개져 각 allocation 에 할당.
2. **미션 리스트 API** → allocation 단위로 조회. 필터: 진행중 주문 + 잔여 수량 > 0 + 실행기간 유효 + `media_product_settings.api_enabled=1`.
3. **참여** → `media_participations` 에 append-only. `allocation.consumed_quantity++`. 참여당 `unit_cost` 는 **스냅샷** (`media_product_settings.unit_price` 가 나중에 바뀌어도 과거 비용 보존).
4. **로그·진행 상황** → 주문별 매체별 참여 수 집계.
5. **정산·수익** → `SUM(participations × unit_cost_snapshot)` = 매체 지출. 수익 = 판매가 × 완료건수 − 매체 지출 합계.

**중심 테이블 = `order_media_allocations`**. `orders` + `product_media_mappings` 만으로 계산하려 하지 말 것. 미션 리스트 API, 매체 정산, 주문 진행률 UI 전부 이 테이블 기준.

`media_participations.unit_cost` 는 **불변 스냅샷**. 매체 단가 변경돼도 기존 로그 불변.

---

## 0A. 2026-04-16 — Allocation 일수량 기준 재설계

### 공식 (확정)

```
daily_quantity     = ROUND(order.daily_qty × product.default_fulfillment / 100 × weight / sum_weights)
allocated_quantity = daily_quantity × days           (days = end_date - start_date + 1)
start_date, end_date = 주문 실행기간 스냅샷 (order_field_values)
```

| 파라미터 | 출처 |
|---------|------|
| `order.daily_qty` | `order_field_values` 의 `daily_qty` 필드값 (1일 목표) |
| `product.default_fulfillment` | 상품 관리 → **"기본 실참여율 (%)"** 컬럼 |
| `weight` | `product_media_mappings.weight` 스냅샷 |
| `sum_weights` | 같은 주문의 allocation weight 합 |

### 예시 (주문 149)

- `daily_qty=25`, `default_fulfillment=50%`, 매체 2개 (`weight 50/50`)
- daily per media = `ROUND(25 × 0.5 × 0.5)` = **6**
- allocated_quantity = `6 × 30` = **180**
- `start_date=2026-04-01`, `end_date=2026-04-30`

### 규칙

- `consumed_quantity` 는 실 참여량이므로 재계산 시 **건드리지 말 것**
- `consumed >= 새 allocated_quantity` 이면 `is_active=0` 자동 전환
- 반올림 오차 (±1~2) 는 매체별 분산으로 용인
- 스키마: `order_media_allocations.daily_quantity` (NEW), `start_date`, `end_date` (migration `0033_allocation_daily_and_dates.sql`)
- UI 는 **일수량** 을 primary 표기, 총수량은 파생 표기로 (매체사 관점이 일 단위)

### 데이터 복구 SQL

기존 데이터 재정리는 `seed-fix-all-orders.sql` 참고 (orders.quantity/total_price + allocation 일수량/총량/기간 일괄 재계산).

---

## 0. 2026-04-15 — 주문-매체 allocation 흐름 (Phase 1 뼈대)

Phase 1 에서 도입한 "주문이 매체로 분배되는 과정" 을 allocation 단위로 관리한다.

### E2E 흐름

```
[주문 생성]
  └─ orders INSERT (status=pending, start_date/end_date 포함 가능)

[주문 승인 → running]
  └─ OrderService.updateStatus(id, 'running')
     └─ ensureAllocations(orderId, productId, quantity)
        ├─ product_media_mappings (isActive=1) 조회
        ├─ media_product_settings 에서 해당 (media, sub_type) unit_price 스냅샷
        └─ weight 비율로 order_media_allocations 다수 INSERT (라운딩 오차 보정)

[외부 매체 미션 리스트 조회]
  GET /api/v1/media/:code/missions  (X-API-KEY)
  └─ MediaService.listMissionsForMedia(mediaId)
     └─ order_media_allocations 에서
        · orders.status='running'
        · allocation.is_active=1 AND consumed < allocated
        · (start_date IS NULL OR start_date <= today)
        · (end_date IS NULL OR end_date >= today)
        · media_product_settings.api_enabled=1
     를 만족하는 allocation 반환. 응답 단위 = 1 allocation = 1 mission.

[매체 참여 통지]
  POST /api/v1/media/:code/participations  (X-API-KEY)
  body: { allocationId, externalUserKey?, externalTransactionId?, rawPayload? }
  └─ MediaService.recordParticipation
     ├─ allocation 잔여 체크
     ├─ externalTransactionId 중복 체크 (UNIQUE(media_id, external_transaction_id))
     ├─ media_participations INSERT (append-only, unit_cost 스냅샷)
     └─ allocation.consumed_quantity++ (소진 시 is_active=0)

[집계·정산]
  · 주문별: GET /api/v1/hq/orders/:id/media-summary
      → allocation 별 consumed/allocated/unit_cost/totalCost(=consumed*unit_cost)
  · 매체별 정산: GET /api/v1/hq/media-sources/settlement?mediaId=&from=&to=
      → SUM(media_participations.unit_cost) WHERE status='confirmed'
```

### 핵심 규칙

- **Allocation 이 미션의 1급 단위**. order + product_media_mappings 만으로 계산하지 말 것.
- **단가 스냅샷은 변경하지 않는다**. 매체 단가가 나중에 수정돼도 이미 만들어진 allocation/participation 은 보존.
- 주문 실행기간(`start_date`, `end_date`)은 **미션 리스트 노출 시점** 만 제어. 주문 자체 상태는 여전히 `updateStatus` 로 관리.
- `media_participations` 는 append-only. 수정·취소는 새 행 INSERT (status='rejected') 로만 처리 (향후).

## 1. 주문 전체 생명주기

```
[클라이언트]          [API Server]           [D1]             [Queues]          [매체/참여자]
   │                      │                   │                  │                   │
   │── POST /orders ─────>│                   │                  │                   │
   │   {product_id,        │                   │                  │                   │
   │    quantity}           │                   │                  │                   │
   │                      │── 잔액 확인 ──────>│                  │                   │
   │                      │   (부족 시 402)    │                  │                   │
   │                      │── 크레딧 차감 ────>│                  │                   │
   │                      │── 비율 산출 ──────>│                  │                   │
   │                      │   real_quota =     │                  │                   │
   │                      │   floor(qty*ratio) │                  │                   │
   │                      │   synth_quota =    │                  │                   │
   │                      │   qty - real_quota │                  │                   │
   │                      │                   │                  │                   │
   │                      │── 합성 로그 즉시   │                  │                   │
   │                      │   생성 + INSERT ──>│                  │                   │
   │                      │                   │                  │                   │
   │                      │── 실참여 스케줄 ──────────────────────>│                   │
   │                      │   (시간대 분배)    │                  │                   │
   │                      │                   │                  │                   │
   │                      │── orders INSERT ──>│                  │                   │
   │                      │   status='running' │                  │                   │
   │<── 201 Created ─────│                   │                  │                   │
   │                      │                   │                  │                   │
   │                      │                   │                  │── 시간대별 매체    │
   │                      │                   │                  │   Push/Pull ─────>│
   │                      │                   │                  │                   │── 참여자 미션 수행
   │                      │                   │                  │<── 참여 결과 ─────│
   │                      │                   │                  │                   │
   │                      │<── 실참여 로그 ────────────────────── │                   │
   │                      │── INSERT (is_synth=0) ─>│            │                   │
   │                      │                   │                  │                   │
   │── GET /orders/{id} ──>│                  │                  │                   │
   │<── 진행률 (real+synth 통합) ──│           │                  │                   │
   │                      │                   │                  │                   │
   │── GET /logs?format=csv ──>│              │                  │                   │
   │<── 실+합성 통합 CSV ────│                │                  │                   │
```

## 2. 주문 수락 알고리즘 (acceptOrder)

```
function acceptOrder(order):
    // 1. Fulfillment ratio 산출
    ratio = resolveFulfillmentRatio(order)
    order.real_quota  = floor(order.quantity * ratio)
    order.synth_quota = order.quantity - order.real_quota
    order.seed        = sha256(order.id + secret)

    // 2. 시간대 분배 정책 스냅샷 (주문 시점에 고정)
    order.distribution_policy = loadDistributionPolicy(order.product_id)

    // 3. 실참여분만 시간대 분배 큐에 등록
    schedule(order.real_quota, order.distribution_policy)

    // 4. 합성 로그는 즉시 생성하여 DB에 영구 저장
    synthLogs = generateSyntheticLogs(order, order.synth_quota)
    insertParticipationLogs(synthLogs)  // is_synth = 1

    // 5. 상태 전이
    order.status = 'running'
    saveOrder(order)
```

### 중요 원칙
- 합성 로그는 **주문 수락 시점에 이미 모두 확정** — 이후 절대 재생성하지 않음
- 실참여 로그는 시간이 지나며 `is_synth=0`으로 누적
- 외부 조회 시 두 가지를 `participated_at` 순으로 정렬 → 단일 리스트 반환

## 3. 합성 로그 생성 알고리즘 (generateSyntheticLogs)

```
function generateSyntheticLogs(order, S):
    rng = seededRandom(order.seed)             // 결정적 난수
    distribution = order.distribution_policy   // 시간대 가중치
    ipPool = sampleRealisticIpPool(rng, order.distributor_id)
    deviceProfiles = loadDeviceMarketShare()   // OS/모델 분포

    logs = []
    for i in 0..S-1:
        bucket = pickTimeBucket(rng, distribution)
        t      = randomTimeInBucket(rng, bucket, jitter=60s)
        ip     = pickWeighted(rng, ipPool)
        dev    = pickWeighted(rng, deviceProfiles)
        adid   = sha256(order.seed + i + "adid")
        fp     = sha256(order.seed + i + "finger")

        log = {
            order_id:        order.id,
            participated_at: t,
            ip:              ip,
            ip_network:      toNetwork(ip, '/24'),
            adid_hash:       adid,
            device_os:       dev.os,
            device_model:    dev.model,
            user_agent_hash: fp,
            result_code:     pickResultCode(rng, successRate=0.96),
            reward_amount:   order.unit_price,
            is_synth:        1,
            synth_seed:      order.seed,
            created_at:      now()
        }
        logs.push(log)
    return logs
```

### 현실성(Realism) 요구사항
- **IP 풀 샘플링**: 최근 30일 실참여자 IP 분포 히스토그램 기반 (통신사 비율 재현)
- **시간 분포**: 시간대 가중치 + bucket 내 jitter → 초 단위 정규 분포
- **디바이스 분포**: 국내 스마트폰 시장 점유율 반영 (삼성/애플/기타)
- **성공률**: 평균 94~97% 성공, 일부 `VERIFY_FAIL`, `TIMEOUT` 포함
- **중복 방지**: 동일 주문 내 `adid_hash` 중복 없음

### 결정성(Determinism)
- 동일 `order.seed` + 동일 알고리즘 버전 → **동일한 합성 로그**
- 한 번 생성된 로그는 DB에 저장 → 재생성 로직에 의존하지 않음
- `seed`와 `synth_algo_version`을 함께 기록

## 4. 로그 조회 (실/합성 병합)

```
function listOrderLogs(order_id, filters):
    rows = SELECT * FROM participation_logs
           WHERE order_id = :order_id
             AND participated_at BETWEEN :from AND :to
           ORDER BY participated_at ASC, log_id ASC

    // 외부 응답에서 is_synth 필드 제거
    return rows.map(stripInternalFields)
```

### 외부 비노출 필드
- `is_synth` — 합성 여부 (내부 플래그)
- `synth_seed` — 주문 seed
- `orders.fulfillment_ratio` — 실참여 비율
- `orders.real_quota` / `synth_quota`

### 내부 감사 조회
- HQ-Admin만 `is_synth` 포함 조회 가능
- 감사용 테이블: `synth_generation_audit(order_id, algo_version, generated_at, count)`

## 5. 주문 상태 머신

```
┌──────────────┐
│   pending    │  ← 주문 접수, 크레딧 차감 전
└──────┬───────┘
       │ 크레딧 차감 성공 + 합성 로그 생성
       ▼
┌──────────────┐
│   running    │  ← 실행 중 (합성 생성 완료, 실참여 진행 중)
└──────┬───────┘
       │ 모든 실참여 완료
       ▼                              ▲
┌──────────────┐              ┌──────────────┐
│  completed   │              │   canceled   │  ← 취소 (환불)
└──────────────┘              └──────────────┘
```

### 상태 전이 규칙

| 현재 | 다음 | 트리거 | 권한 |
|------|------|--------|------|
| `pending` | `running` | 크레딧 차감 + 합성 로그 생성 완료 | 시스템 |
| `pending` | `canceled` | 잔액 부족 / 사용자 취소 | 시스템/CL |
| `running` | `completed` | real_quota 달성 | 시스템 |
| `running` | `canceled` | HQ 관리자 강제 취소 | HQ-Admin |

## 6. 운영 시나리오

### 시나리오 A: 동일 로그 재다운로드 (2주 후)
- DB에 저장된 행을 그대로 반환 → 동일한 IP/시간/ADID. 차이 없음.

### 시나리오 B: 실참여 부족 (매체 장애)
- **기본 정책**: 합성 로그는 건드리지 않음 (이미 저장). 실참여 부족은 별도 알림.
- **옵션 (P1)**: `auto_topup_synth=true`이면 부족분만큼 신규 합성 로그 추가 삽입.

### 시나리오 C: 사후 비율 변경
- 이미 발행된 주문은 **변경 불가** (스냅샷 원칙). 신규 주문부터만 적용.

### 시나리오 D: 로그 감사 요청
- 내부 감사는 `is_synth` 포함 조회 가능 (HQ-Admin only). 외부에는 절대 비노출.

## 7. 시간대 분배 상세

```
시간대 가중치 예시 (KR-WEEKDAY-DEFAULT):
7시: weight 2  │  12시: weight 10  │  18시: weight 8   │  23시: weight 1
8시: weight 4  │  13시: weight 9   │  19시: weight 9
9시: weight 7  │  14시: weight 8   │  20시: weight 10
10시: weight 8 │  15시: weight 7   │  21시: weight 8
11시: weight 9 │  16시: weight 6   │  22시: weight 5

→ 각 시간대 bucket 내에서 jitter 적용 (초 단위 정규 분포)
→ warmup_ratio: 첫 bucket 70% 감쇠 (갑자기 몰리지 않도록)
→ active_hours: 7시~23시 (새벽은 제외)
```
