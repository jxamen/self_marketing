# Media 비즈니스 플로우

> **최종 업데이트**: 2026-04-16

## 0C. 2026-04-16 — 매체-상품 아키텍처 (M:N)

매체 = 외부 파트너 앱 (예: 그래비티랩스, 토스, SK). 참여자를 공급하는 **채널**.
매체 ≠ 상품의 상위 그룹. 매체와 상품은 **M:N 관계**.

### 원칙

- 상품별로 다양한 참여 로직 → 주문이 들어오면 여러 매체에 분산 배분
- 매체별로 상품이 다를 수 있으므로 **고정 필드 대신** `media_product_settings` 테이블로 분리

### 실무 반영

- `media_sources.unit_price` 컬럼 **제거** → `media_product_settings` 로 이동
- `media_product_settings` 키: `(media_id, sub_type_code)` — api_enabled, sort_method, daily_max_participation, rejoin_limit_days, unit_price
- 주문 실행 시 매체 분산 (`order_media_allocations`) 는 위 Orders 도메인 참조

---

## 0B. 2026-04-16 — 포스트백 페이로드 vs 상품 동적 필드 역할 분리

매체 포스트백 페이로드와 상품 동적 필드는 **목적이 다르다**. UI/검증 동선 설계 시 혼동하지 말 것.

### 포스트백 페이로드 필드 (`media_payload_fields`)

**용도**: 참여 결과를 매체에 통보

**주 구성**:
- **computed** (90%+): `participation_id`, `user_id`, `order_id`, `campaign_id`, `hmac_sig`, `now_iso` 등 시스템 계산값
- **static** (5~10%): 매체 식별자, `status='Y'` 같은 고정값
- **from_product_field** (예외): 상품 동적 필드 값을 굳이 페이로드에 포함할 때만

### 상품 동적 필드 (`product_fields` + `order_field_values`)

**실제 쓰임**:
- **상품 리스트 / 미션 페이지 렌더링** — 장소명/키워드/URL 표시
- **참여 검증** — 해당 URL 방문 / 키워드 검색 여부 확인

### 적용 지침

- **미션 페이지 빌더** / **상품 리스트 UI** 설계 시 → 상품 동적 필드를 **1급 입력** 으로 다룸
- **포스트백 빌더 UX** 다듬을 때 → `computed` + `static` 을 앞쪽·기본값으로 배치, `from_product_field` 는 보조 옵션

---

## 0A. 2026-04-15 주요 개념 추가

### 0.1 운영 모드 (operation_mode)

- **self** (자체 운영): 우리 플랫폼이 랜딩 페이지를 운영 → 매체로 참여 결과만 포스트백 → **월말 정산**
- **partner** (매체사 운영): 매체사가 자체 랜딩을 운영 → 참여 발생 시 우리 시스템에 비용 차감 → **사전 충전**

## 0. 2026-04-15 주요 개념 추가

### 0.1 운영 모드 (operation_mode)

- **self** (자체 운영): 우리 플랫폼이 랜딩 페이지를 운영 → 매체로 참여 결과만 포스트백 → **월말 정산**
- **partner** (매체사 운영): 매체사가 자체 랜딩을 운영 → 참여 발생 시 우리 시스템에 비용 차감 → **사전 충전**

### 0.2 상품 ↔ 매체 분배 (weighted)

한 상품이 여러 매체에 노출될 때 `product_media_mappings.weight` 기반으로 분배.

```
상품 A 실제진행비율(fulfillment_ratio) 50% × 주문 100건 = 실참여 50건
매체 분배 (weight 합계=100):
  - 매체 X: weight 60 → 30건
  - 매체 Y: weight 40 → 20건
```

- **로직 고정**: `weighted` 만 지원 (sequential/random 없음)
- **검증**: 활성 매핑(is_active=1)의 weight 합계 = 100 강제 (validator + UI 모두)

### 0.3 매체 담당자 (manager_user_id)

- 매체 ↔ 사용자 연결은 `media_sources.manager_user_id` **FK 1곳** 이 source of truth
- 역할(role) 필터 없음 — 일반 회원 아무나 지정 가능
- 로그인 시 "내가 담당하는 매체" 조회: `SELECT * FROM media_sources WHERE manager_user_id = ?`
- 매체 통계/비용 청구 용도

### 0.4 세부유형별 단가 (media_product_settings)

매체마다 지원하는 상품 세부유형(`product_sub_types.code`)이 다르며 단가도 상이.

- UI에서 "+ 세부유형 추가" 드롭다운으로 동적 추가/삭제 (대분류별 그룹)
- **리워드 sub_type 만** 정렬/일최대참여/재참여제한 노출, 그 외 유형은 단가 + API on/off 만
- 단가 단일화: `product_media_mappings.unit_price`는 제거. 단가는 여기 한 곳에서만.

## 0.5 포스트백 페이로드 빌더

(매체, 상품) 조합마다 페이로드 필드 정의. `value_source` 3종:

| value_source | 용도 | 채우는 값 |
|--------------|------|----------|
| `static` | 고정값 | `static_value` 그대로 송신 (예: `status=Y`, `pub_key=XXXX`) |
| `computed` | 시스템 계산값 | `computed_key` 참조 (예: `participation_id`, `now_iso`, `hmac_sig`) |
| `from_product_field` | 상품 동적필드 | `product_fields.field_key` 참조 (예: `keyword`, `place_url`) — transform 적용 가능 |

**UI**: 매체 상세 페이지 포스트백 페이로드 탭 → 상품 선택 드롭다운 → 해당 (매체, 상품) 조합의 필드 빌더.

**computed_key 지원 키**: order_id, participation_id, user_id, campaign_id, now_iso, now_unix, today_ymd, hmac_sig, result_code, status

### 레거시 매체 마이그레이션 (seed-media-postback.sql, 2026-04-15)

`boosting_shop/manager/extend/reword.extend.php` 의 11개 postback 함수 기준으로 매체 seed:

| 매체 코드 | 엔드포인트 | 메서드 | 특수사항 |
|----------|-----------|--------|---------|
| gravity | https://prod-omega.moneywalk.money/boostingshop-postback | POST JSON | - |
| adpopcon | https://apapi.adpopcorn.com/ap/v1/postback/thirdparty/jcurve | POST JSON | HMAC-SHA256(transkey:ukey, secret) |
| mocation | https://api.mgadsgate.io/mocation/main/mocation_postback.php | POST JSON | pub_key static |
| digitalnomad | https://digitalnomad.kr/api/reward/postback.php | POST JSON | - |
| comup | https://companyofferwall.comup.io/jcurve | POST JSON | price 맵: 20→10000, 25→12000 |
| pomission | https://api.pomission.com/api/v1/offerwall/participation/jcurve | POST JSON | - |
| mpang | https://bshop.snsfly.kr/ads/boostshop/ | POST JSON | - |
| brothermaze | https://api.bomyeon.com/api/v1/gifts/offerwall/boosting-shop/earn | POST JSON | - |
| oh | https://w6.ohpoint.co.kr/charge/commit/boostings.do | POST raw query | resultCode 51(중복)/52(종료) 체크 |
| buzzvil | https://api-ex.rc.avatye.com/postback/naver | POST raw query | - |
| ycnetworks(_bonus) | https://ad_api.viewreply.kr/reward-point(-card) | POST JSON | X-API-KEY 헤더 |



## 1. 매체 등록 플로우

```
관리자 (HQ)
    │
    ▼
┌──────────────────┐
│ 1. 어댑터 타입 선택 │  ← PULL | PUSH | HYBRID
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 2. 인증 정보 설정  │  ← API Key, Secret, Webhook URL
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 3. 파라미터 매핑   │  ← 매체 필드 → 내부 필드 매핑
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 4. 연결 테스트    │  ← Test API call + Webhook ping
└──────┬───────────┘
       │
       ├─ 실패 → 오류 표시, 설정 수정
       │
       ▼ (성공)
┌──────────────────┐
│ 5. 활성화         │  ← status: ACTIVE
└──────────────────┘
```

### 어댑터 타입별 설정

| 어댑터 타입 | 필수 설정 | 선택 설정 |
|------------|----------|----------|
| `PULL` | api_endpoint, api_key, fetch_interval | field_mapping, filter_rules |
| `PUSH` | webhook_url, hmac_secret | retry_config, batch_size |
| `HYBRID` | 양쪽 모두 | sync_direction_priority |

## 2. 매체 사용자 온보딩

```
관리자 (HQ)                    매체 사용자
    │                              │
    ▼                              │
┌──────────────┐                   │
│ 1. 초대 발송  │ ── 이메일/SMS ──→ │
└──────────────┘                   │
                                   ▼
                           ┌──────────────┐
                           │ 2. 초대 수락   │
                           │    계정 생성   │
                           └──────┬───────┘
                                  │
                                  ▼
                           ┌──────────────┐
                           │ 3. 포탈 로그인 │
                           │    비밀번호 설정│
                           └──────┬───────┘
                                  │
                                  ▼
                           ┌──────────────┐
                           │ 4. 대시보드    │
                           │    접근 가능   │
                           └──────────────┘
```

### 매체 사용자 권한

| 권한 | 설명 | 기본값 |
|------|------|--------|
| `VIEW_STATS` | 일별/월별 통계 조회 | O |
| `VIEW_SETTLEMENT` | 정산 내역 조회 | O |
| `DOWNLOAD_LOGS` | 로그 파일 다운로드 | O |
| `MANAGE_USERS` | 소속 사용자 관리 | X (관리자만) |

## 3. 매체 포탈 일상 사용

```
매체 사용자 로그인
       │
       ▼
┌──────────────────────────────────────────────┐
│              매체 포탈 대시보드                  │
│                                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│  │ 일별 참여  │ │ 월별 정산  │ │ 로그 다운 │     │
│  │ 현황 조회  │ │ 금액 조회  │ │ 로드      │     │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘     │
│       │            │            │            │
│       ▼            ▼            ▼            │
│  참여 건수     정산 금액     CSV/XLSX         │
│  금액 합계     지급 상태     파일 생성         │
│  시간대별 분포  입금 예정일   R2 다운로드       │
└──────────────────────────────────────────────┘
```

### 일별 참여 현황 조회

```
GET /api/media/stats/daily?from=2026-04-01&to=2026-04-12

Response:
┌────────────┬──────────┬──────────┬──────────┐
│    날짜     │ 참여 건수  │ 완료 건수  │   금액    │
├────────────┼──────────┼──────────┼──────────┤
│ 2026-04-12 │    150   │    142   │ ₩284,000 │
│ 2026-04-11 │    180   │    171   │ ₩342,000 │
│ ...        │    ...   │    ...   │   ...    │
└────────────┴──────────┴──────────┴──────────┘
```

### 월별 정산 조회

```
GET /api/media/settlements?year=2026

Response:
┌─────────┬────────────┬──────────┬──────────┐
│   월     │   총 금액   │   상태    │ 지급 예정  │
├─────────┼────────────┼──────────┼──────────┤
│ 2026-03 │ ₩5,200,000 │ 지급완료   │ 2026-04-10│
│ 2026-04 │ ₩2,100,000 │ 정산대기   │ 2026-05-10│
└─────────┴────────────┴──────────┴──────────┘
```

## 4. Webhook 플로우

매체에서 이벤트를 수신하거나, 매체로 이벤트를 발송할 때의 플로우.

### 수신 (Inbound Webhook)

```
매체 서버
    │
    ▼ POST /api/webhooks/media/:media_id
    │
┌──────────────────┐
│ 1. HMAC 검증      │  ← X-Signature 헤더 + hmac_secret
└──────┬───────────┘
       │
       ├─ 검증 실패 → 403 Forbidden + 로그 기록
       │
       ▼ (검증 성공)
┌──────────────────┐
│ 2. Payload 파싱   │  ← 매체 포맷 → 내부 포맷 변환
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 3. Queue 발행     │  ← 비동기 처리를 위해 Queue에 적재
└──────┬───────────┘
       │
       ▼
│ 200 OK (즉시 응답) │
```

### HMAC 검증 로직

```
expected = HMAC-SHA256(request_body, media.hmac_secret)
actual   = request.headers['X-Signature']

if (timingSafeEqual(expected, actual)) → PASS
else → REJECT
```

### 발신 (Outbound Webhook)

```
내부 이벤트 발생
       │
       ▼
┌──────────────────┐
│ 1. Payload 구성   │  ← 내부 포맷 → 매체 포맷 변환
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 2. HMAC 서명      │  ← X-Signature 헤더 생성
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ 3. HTTP POST 전송 │  ← 매체 webhook_url
└──────┬───────────┘
       │
       ├─ 성공 (2xx) → 완료
       │
       ├─ 실패 → Retry (exponential backoff, 최대 5회)
       │         1차: 10초 → 2차: 30초 → 3차: 90초 → 4차: 270초 → 5차: 810초
       │
       └─ 5회 실패 → Dead Letter Queue + 알림 발송
```

## 5. Health Check

매체 연동 상태를 주기적으로 확인한다.

```
┌──────────────────┐
│  Cron: 매 5분     │
└──────┬───────────┘
       │
       ▼ (ACTIVE 상태인 매체 순회)
┌──────────────────┐
│ API Ping 전송     │  ← adapter.healthCheck()
└──────┬───────────┘
       │
       ├─ 응답 정상 → status: HEALTHY, last_health_check 갱신
       │
       ├─ 응답 지연 (>5초) → status: DEGRADED, 경고 알림
       │
       ├─ 응답 실패 → failure_count++
       │  ├─ 3회 연속 실패 → status: UNHEALTHY, 알림 발송
       │  └─ 5회 연속 실패 → Kill-switch 자동 ON
       │
       └─ 타임아웃 (>30초) → status: TIMEOUT, 알림 발송
```

## 6. Kill-Switch 플로우

```
                    ┌──────────────┐
                    │  Kill-Switch │
                    │   TRIGGER    │
                    └──────┬───────┘
                           │
             ┌─────────────┼─────────────┐
             │             │             │
             ▼             ▼             ▼
        자동 트리거     수동 트리거     API 트리거
        (Health 5회     (관리자 UI    (HQ API
         연속 실패)      버튼 클릭)     호출)
             │             │             │
             └─────────────┼─────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │ KV 플래그 SET │  ← kill:{media_id} = true
                    └──────┬───────┘
                           │
             ┌─────────────┼─────────────┐
             ▼             ▼             ▼
        신규 참여       진행 중 참여     Webhook
        즉시 차단       완료 허용       수신 차단
                                        │
                           ┌─────────────┘
                           ▼
                    ┌──────────────┐
                    │ 알림 발송     │  ← Slack + 이메일
                    └──────────────┘
```

## 7. 매체 정산 플로우

```
월말 마감
   │
   ▼
┌──────────────────┐
│ 1. 월간 참여 집계  │  ← media_daily_stats → media_monthly_stats
└──────┬───────────┘
   │
   ▼
┌──────────────────┐
│ 2. 단가 적용       │  ← 매체별 단가 × 완료 건수
└──────┬───────────┘
   │
   ▼
┌──────────────────┐
│ 3. 정산서 생성     │  ← media_settlements INSERT
└──────┬───────────┘
   │
   ▼
┌──────────────────┐
│ 4. 관리자 확인     │  ← status: PENDING → CONFIRMED
└──────┬───────────┘
   │
   ▼
┌──────────────────┐
│ 5. 지급 처리       │  ← status: CONFIRMED → PAID
└──────────────────┘
```
