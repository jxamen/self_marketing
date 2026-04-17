# 매체사 연동 API 가이드 (Partner API Reference)

> **대상 독자**: 본 플랫폼에 미션을 노출하고 참여를 보고하는 외부 매체(Publisher/Offerwall) 개발자
> **API 버전**: v1
> **문서 최종 갱신**: 2026-04-16
> **문서 버전**: 1.0.0

---

## 1. 개요 (Overview)

### 1.1 이 API 로 할 수 있는 것

| # | 기능 | Endpoint |
|---|------|----------|
| 1 | 지금 참여 가능한 미션(캠페인) 리스트 조회 | `GET /api/v1/media/{code}/missions` |
| 2 | 특정 미션의 참여 가능 여부 + 랜딩 URL 확인 | `GET /api/v1/media/{code}/missions/{allocationId}` |
| 3 | 유저가 미션을 완료했음을 서버에 통지 | `POST /api/v1/media/{code}/participations` |
| 4 | (옵션) 플랫폼 → 매체 포스트백 수신 | 매체가 지정한 `webhookUrl` 로 전송 |

### 1.2 두 가지 연동 패턴

매체사 특성에 따라 둘 중 하나(또는 둘 다)를 선택하세요.

**A. 매체 자체 수행형 (Self-Serve)** — 매체가 자기 앱/웹에서 유저 미션을 수행시키고, 완료되면 `POST /participations` 로 보고.
 → §4.1 + §4.3 사용.

**B. 랜딩 리다이렉트형 (Redirect)** — 유저를 플랫폼이 호스팅하는 **미션 랜딩 페이지**로 보내고, 완료 후 플랫폼이 매체 `webhookUrl` 로 포스트백.
 → §4.1 + §4.2 + §5 사용. (부스팅샵 기존 `participationCheck → landingUrl → postback` 과 동일한 흐름)

### 1.2 전체 연동 플로우

```
 ┌──────────┐   1. 미션 리스트 요청 (GET /missions)
 │          │ ─────────────────────────────────────▶ ┌──────────────┐
 │  매체사  │                                         │              │
 │  서버    │ ◀─────────────────────────────────────  │  플랫폼 API  │
 │          │   2. [{ allocationId, title, price, … }]│              │
 │          │                                         │              │
 │          │   3. 매체 유저에게 미션 노출 / 유저 참여  │              │
 │          │                                         │              │
 │          │   4. 참여 통지 (POST /participations)   │              │
 │          │ ─────────────────────────────────────▶ │              │
 │          │                                         │              │
 │          │ ◀─────────────────────────────────────  │              │
 │          │   5. { data: { id, unitCost, … } } 201 │              │
 │          │                                         │              │
 │          │   6. (옵션) 포스트백 수신               │              │
 │          │ ◀─────────────────────────────────────  │              │
 └──────────┘                                         └──────────────┘
```

1. 매체사는 주기적으로(권장 30~300초) `/missions` 를 폴링하여 현재 노출 가능한 캠페인을 가져간다.
2. 자사 유저에게 노출하고, 유저가 미션을 완료하면 `/participations` 로 보고한다.
3. 보고가 성공(201)하면 **정산 대상**으로 확정된다.
4. 추가로 플랫폼에서 매체 `webhookUrl` 로 포스트백을 보내는 경우, HMAC 서명을 검증한 뒤 처리하면 된다.

---

## 2. 공통 규약 (Common Conventions)

### 2.1 Base URL

| 환경 | URL |
|------|-----|
| Production | `https://api.example.com` *(도메인은 담당자가 별도 전달)* |
| Staging | `https://stg-api.example.com` |

모든 경로는 `/api/v1/` 프리픽스로 시작합니다.

### 2.2 Content-Type / Charset

- 요청/응답 모두 `application/json; charset=utf-8`
- 모든 문자열은 UTF-8 로 인코딩해야 합니다.

### 2.3 표준 응답 포맷

**성공 (단건)**

```json
{ "data": { ... } }
```

**성공 (목록)**

```json
{ "data": [ { ... }, { ... } ] }
```

**에러**

```json
{ "error": { "code": "ERROR_CODE", "message": "사람이 읽을 수 있는 설명" } }
```

모든 응답에는 추적용 헤더가 포함됩니다.

```
X-Request-Id: 8f1d2b2a-4c0a-4b3a-9f1e-1c2b3a4d5e6f
```

장애 리포트를 주실 때 이 값을 같이 보내주시면 추적이 훨씬 빨라집니다.

### 2.4 시간 / 타임존

- 모든 날짜/시각은 **ISO 8601** 포맷.
- 날짜만: `YYYY-MM-DD` (예: `2026-04-16`)
- 시각 포함: `YYYY-MM-DDTHH:mm:ssZ` (UTC) 또는 `+09:00` 포함.
- 시스템 기준 타임존은 **Asia/Seoul (KST, UTC+9)** 이며, 날짜 경계도 KST 기준으로 판단됩니다.

### 2.5 숫자

- 금액(`price`, `unitCost`): 원 단위, 소수점 허용(`real`). 예: `120.5`
- 수량(`remainingQuantity` 등): 정수.

### 2.6 Rate Limit (권장)

| 엔드포인트 | 권장 폴링/호출 주기 |
|------------|--------------------|
| `GET /missions` | **30초 이상** 간격 권장, 최소 10초 이상 |
| `POST /participations` | 실참여 1건 = 1 요청. 버스트 시에도 초당 50건 이하 유지 권장 |

과도한 호출은 `429 LIMIT_EXCEEDED` 로 차단될 수 있습니다.

### 2.7 IP Allowlist (선택)

매체별로 `allowed_ips` 를 등록해두면, 그 외 IP 에서의 호출은 차단됩니다. 사용하시려면 담당자에게 고정 아웃바운드 IP 대역을 전달해주세요.

---

## 3. 인증 (Authentication)

### 3.1 자격 증명

연동 시 담당자가 두 개의 값을 전달합니다.

| 항목 | 설명 | 예시 |
|------|------|------|
| `code` | 매체 식별 코드. URL path 에 포함 | `gravity` |
| `apiKey` | 공유 비밀키. **절대 클라이언트/앱에 노출 금지** | `mk_live_3f0c…` |

### 3.2 요청 방식

모든 매체사 API 는 **HTTP Header** 로 API 키를 전달합니다.

```
X-API-KEY: mk_live_3f0c4d2a9b8e1f7a…
```

헤더 이름은 대소문자 구분 없음 (`X-API-KEY`, `x-api-key` 모두 허용).

### 3.3 실패 시 응답

| 상태 | code | 원인 |
|------|------|------|
| 401 | `MISSING_API_KEY` | 헤더 누락 |
| 401 | `INVALID_API_KEY` | code/apiKey 쌍이 일치하는 매체가 없음 |
| 403 | `MEDIA_INACTIVE` | 매체 상태가 `active` 가 아님 (일시 정지/Kill-switch 포함) |

### 3.4 보안 주의사항

- API 키는 **서버 사이드에서만** 사용합니다. 앱/웹 클라이언트에 하드코딩 금지.
- 로테이션이 필요하면 담당자에게 요청 → 발급 후 24시간 이내 이전 키 폐기.
- 유출이 의심되면 즉시 담당자에게 통보 → 플랫폼 쪽 `killSwitch` 를 즉시 활성화합니다.

---

## 4. 엔드포인트

### 4.1 `GET /api/v1/media/{code}/missions`

현재 매체에 노출 가능한 미션(캠페인) 리스트를 반환합니다.

#### 4.1.1 Path Parameters

| 이름 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `code` | string | O | 매체 코드 |

#### 4.1.2 Headers

```
X-API-KEY: {apiKey}
```

#### 4.1.3 Query Parameters

없음. (향후 `productType` 등 필터가 추가될 수 있지만, 현재는 전량 반환입니다.)

#### 4.1.4 Request 예시

```http
GET /api/v1/media/gravity/missions HTTP/1.1
Host: api.example.com
X-API-KEY: mk_live_3f0c4d2a9b8e1f7a…
Accept: application/json
```

```bash
curl -sS \
  -H "X-API-KEY: $API_KEY" \
  "https://api.example.com/api/v1/media/gravity/missions"
```

#### 4.1.5 Response 200

```json
{
  "data": [
    {
      "allocationId": 10421,
      "campaignId": 3301,
      "campaignCode": "N_SHOP_KEYWORD",
      "productType": "NAVER",
      "title": "[네이버 쇼핑 키워드] 무선 이어폰 추천",
      "description": "지정 키워드로 검색 후 상품을 클릭해 주세요.",
      "price": 320,
      "sortMethod": "sequential",
      "dailyMaxParticipation": 5,
      "rejoinLimitDays": 1,
      "weight": 70,
      "remainingQuantity": 842,
      "startDate": "2026-04-16",
      "endDate": "2026-04-30",
      "fields": {
        "keyword": "무선 이어폰 추천",
        "search_keyword": "무선 이어폰 추천",
        "landing_url": "https://smartstore.naver.com/…",
        "mall_name": "OOO 스토어"
      }
    }
  ]
}
```

#### 4.1.6 Response 필드

| 필드 | 타입 | 설명 |
|------|------|------|
| `allocationId` | integer | **핵심**. 참여 보고(`POST /participations`) 시 그대로 보내야 하는 키 |
| `campaignId` | integer | 캠페인(주문) 식별자. 여러 `allocation` 이 하나의 캠페인에 속할 수 있음 |
| `campaignCode` | string | 상품 세부유형 코드 (예: `N_SHOP_KEYWORD`, `CAPTURE_VERIFY`) |
| `productType` | string | 상품 대분류 코드 (예: `NAVER`, `COUPANG`, `REWARD`) |
| `title` | string | 매체 유저에게 노출할 미션 제목. 플랫폼이 자동 조합 |
| `description` | string \| null | 상세 설명 |
| `price` | number | 참여 1건 성공 시 **매체에 지급되는 단가**(원). 정산 기준 |
| `sortMethod` | string | 매체 UI 추천 정렬 방식. `sequential` \| `random` \| `place_sort` \| `least_participation` |
| `dailyMaxParticipation` | integer | 한 유저의 하루 최대 참여 횟수 (매체 측에서도 강제 권장) |
| `rejoinLimitDays` | integer | 같은 유저가 같은 `allocationId` 를 다시 참여 가능해지기까지 대기일 |
| `weight` | integer | 분배 가중치(0~100). 정렬 참고용 |
| `remainingQuantity` | integer | 남은 수량. 0이 되면 해당 `allocation` 은 자동으로 사라집니다 |
| `startDate` / `endDate` | string \| null | 실행 기간. `null` 이면 제한 없음 |
| `fields` | object<string,string> | 캠페인별 **동적 필드**. 키워드/URL/이미지 가이드 등 실제 미션 수행에 필요한 값들 |

> **`fields` 키 카탈로그(주요)**
> `keyword`, `search_keyword`, `landing_url`, `mall_name`, `place_name`, `place_url`, `title`, `guide_image_url`, `tags`, `hashtag`, `review_text_min_len`, `image_min_count`
> 상품(세부유형)별로 키 셋이 다릅니다. 모르는 키는 **그대로 통과**시키고, 필요한 키만 매체 측에서 사용하세요.

#### 4.1.7 필터링 규칙 (서버가 제외하는 건)

아래 조건 중 하나라도 해당하는 캠페인은 응답에 포함되지 않습니다.

1. 주문(`order`) 상태가 `running` 이 아님
2. `remainingQuantity <= 0`
3. 오늘이 `startDate` 이전이거나 `endDate` 이후
4. 해당 (매체 × 세부유형) 에 대해 `apiEnabled = 0`
5. 해당 `allocation` 이 `isActive = 0` (소진 시 자동 전환)

즉, **응답에 포함된 미션 = 지금 이 순간 참여 가능한 미션** 입니다. 별도의 is_active 체크 없이 그대로 노출 가능합니다.

---

### 4.2 `POST /api/v1/media/{code}/participations`

매체 유저가 미션을 완료했을 때 플랫폼에 참여 1건을 보고합니다. 보고 성공 = 정산 대상 확정.

#### 4.2.1 Headers

```
X-API-KEY: {apiKey}
Content-Type: application/json
X-Forwarded-For: 203.0.113.45   (권장 — 유저 실제 IP)
```

#### 4.2.2 Request Body

```json
{
  "allocationId": 10421,
  "externalUserKey": "gravity-user-88213",
  "externalTransactionId": "gravity-tx-20260416-00091234",
  "rawPayload": {
    "deviceId": "…",
    "ua": "…",
    "anything": "…"
  }
}
```

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `allocationId` | integer | **O** | `/missions` 응답에서 받은 값 그대로 |
| `externalUserKey` | string | 권장 | 매체 측 유저 식별자(익명 키). 추후 중복 참여 감지/블랙리스트 연동에 사용 |
| `externalTransactionId` | string | **강력 권장** | **멱등성 키**. `(media, externalTransactionId)` 유니크. 네트워크 재시도 시 반드시 동일 값 전송 |
| `rawPayload` | any | 선택 | 매체에서 보관하고 싶은 자유 형식 데이터. JSON 으로 저장됩니다 |

#### 4.2.3 Request 예시

```bash
curl -sS -X POST \
  -H "X-API-KEY: $API_KEY" \
  -H "Content-Type: application/json" \
  -H "X-Forwarded-For: 203.0.113.45" \
  -d '{
    "allocationId": 10421,
    "externalUserKey": "gravity-user-88213",
    "externalTransactionId": "gravity-tx-20260416-00091234"
  }' \
  "https://api.example.com/api/v1/media/gravity/participations"
```

#### 4.2.4 Response 201

```json
{
  "data": {
    "id": 778211,
    "allocationId": 10421,
    "orderId": 3301,
    "mediaId": 12,
    "externalUserKey": "gravity-user-88213",
    "externalTransactionId": "gravity-tx-20260416-00091234",
    "unitCost": 320,
    "status": "confirmed",
    "ipAddress": "203.0.113.45",
    "rawPayload": "{\"deviceId\":\"…\"}",
    "createdAt": "2026-04-16T10:23:45.000Z"
  }
}
```

- `unitCost` — 참여 시점의 단가 스냅샷. **이 값이 정산액** 입니다.
- `status` — 현재는 항상 `confirmed`. 향후 `pending/rejected` 가 추가될 수 있습니다.

#### 4.2.5 에러 응답

| 상태 | code | 원인 / 권장 처리 |
|------|------|------------------|
| 400 | `VALIDATION` | 요청 스키마 오류 (`allocationId` 누락 등). 재시도 금지 |
| 400 | `ALLOCATION_INACTIVE` | 소진되어 비활성화된 allocation. 노출 중단 |
| 404 | `ALLOCATION_NOT_FOUND` | 존재하지 않는 allocationId. 노출 중단 |
| 409 | `ALLOCATION_EXHAUSTED` | 잔여 수량 0. 노출 중단 후 다음 `/missions` 폴링 결과로 갱신 |
| 409 | `DUPLICATE_TX` | 동일 `externalTransactionId` 재전송. **멱등 성공으로 간주**해도 됨 |
| 401/403 | `MISSING_API_KEY` / `INVALID_API_KEY` / `MEDIA_INACTIVE` | §3.3 참조 |
| 500 | `INTERNAL_ERROR` | 서버 오류. 지수 백오프 후 재시도 |

---

## 5. 포스트백 (플랫폼 → 매체, 선택 기능)

매체별로 `webhookUrl` 과 `hmacSecret` 을 등록해두면, 참여 확정 직후 플랫폼이 매체 엔드포인트로 페이로드를 보낼 수 있습니다. (일부 매체는 "참여 등록은 매체가 먼저 POST" 방식만 쓰고 포스트백을 쓰지 않습니다.)

### 5.1 전송 스펙

- **Method**: `POST` 또는 `GET` (매체별 설정)
- **URL**: 매체가 제공한 `webhookUrl`
- **Headers**:
  - `Content-Type: application/json` (POST)
  - `X-HMAC-Signature: {hex}` (hmacSecret 이 등록된 경우)
- **Body**: `(매체, 상품)` 단위로 플랫폼 어드민에서 설계한 페이로드 필드 세트 (JSON)

### 5.2 서명 검증

HMAC-SHA256, raw body → hex lowercase.

```javascript
// Node.js 검증 예시
const crypto = require("crypto");

function verify(rawBody, signatureHex, secret) {
    const expected = crypto.createHmac("sha256", secret)
        .update(rawBody)
        .digest("hex");
    // timingSafeEqual 권장
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHex));
}
```

### 5.3 payload 필드 카탈로그

매체마다 다르지만, 다음 값들이 자주 사용됩니다 (값의 출처는 플랫폼 어드민에서 `static` / `computed` / `from_product_field` 중 선택).

| 키 (예시) | 출처 | 설명 |
|-----------|------|------|
| `order_id` | computed | 캠페인 ID |
| `participation_id` | computed | 참여 레코드 ID |
| `now_iso` / `now_unix` / `today_ymd` | computed | 서명 시각 |
| `hmac_sig` | computed | HMAC 서명(Body 중복 서명이 필요한 경우) |
| `pub_key` | static | 매체별 고정 키 |
| `keyword`, `place_url`, `landing_url` | from_product_field | 상품 동적 필드에서 추출 |

**Transform** 옵션: `uppercase`, `lowercase`, `trim`, `format_date_ymd`, `format_date_iso`, `json_array_first`, `to_string`, `to_number`.

### 5.4 재시도

현재 포스트백은 단발성입니다. 수신 시 **2xx 이외 응답이면 재시도 없음** → 매체 측에서는 성공 시 반드시 2xx 를 반환해 주세요. (큐 기반 재시도는 Phase 2에 예정)

---

## 6. 에러 코드 전체 목록

| HTTP | code | 설명 |
|------|------|------|
| 400 | `VALIDATION` | 요청 스키마 검증 실패 |
| 400 | `ALLOCATION_INACTIVE` | 비활성 할당에 참여 시도 |
| 401 | `MISSING_API_KEY` | X-API-KEY 헤더 누락 |
| 401 | `INVALID_API_KEY` | code/apiKey 불일치 |
| 403 | `MEDIA_INACTIVE` | 매체 상태가 active 가 아님 |
| 404 | `ALLOCATION_NOT_FOUND` | allocationId 존재하지 않음 |
| 409 | `DUPLICATE_TX` | externalTransactionId 중복 (멱등 응답으로 간주 가능) |
| 409 | `ALLOCATION_EXHAUSTED` | 잔여 수량 0 |
| 429 | `LIMIT_EXCEEDED` | 레이트 리미트 초과 |
| 500 | `INTERNAL_ERROR` | 서버 내부 오류 |

---

## 7. 연동 Best Practices

### 7.1 폴링 최적화

- `/missions` 는 30초 이상 간격으로 폴링.
- `allocationId` + `remainingQuantity` 를 캐시하고, 매 폴링마다 **델타만 UI 반영** 하면 부하가 작습니다.
- 응답이 비어있어도 에러가 아닙니다 (= 지금 노출 가능한 캠페인 0건).

### 7.2 멱등성

- `externalTransactionId` 는 **(매체, 트랜잭션) 유니크** 여야 합니다. 매체 내부 거래번호를 그대로 사용하시는 것을 권장합니다.
- 네트워크 타임아웃으로 응답을 못 받았을 때는 **같은 transactionId** 로 재전송하세요.
  - 이미 처리된 경우 `409 DUPLICATE_TX` → 성공으로 처리.
  - 아직 처리 안 된 경우 `201 Created` → 그대로 정상 기록.

### 7.3 재시도 정책

- `5xx`, 네트워크 에러: 지수 백오프 (1s → 2s → 4s → 8s, 최대 5회) 후 DLQ.
- `4xx` (409 DUPLICATE_TX 제외): 재시도 금지. 스키마/데이터 검토 필요.

### 7.4 로그

최소한 다음 값은 매체 측에서도 영구 보관 권장:

- 요청 `allocationId`, `externalTransactionId`, `externalUserKey`
- 응답 `data.id`, `unitCost`, `createdAt`, `X-Request-Id`
- HTTP 상태 코드, 에러 code/message

정산 불일치 발생 시 `X-Request-Id` 가 있어야 플랫폼 측에서 빠르게 조회 가능합니다.

### 7.5 TLS / 프로토콜

- TLS 1.2 이상 필수.
- HTTP/1.1 또는 HTTP/2. gzip 응답 지원.

---

## 8. FAQ

**Q1. 같은 유저가 여러 `allocationId` 를 완료하면 각각 따로 보고해야 하나요?**
네. 참여 1건당 `POST /participations` 1회 호출이 원칙입니다.

**Q2. `allocationId` 대신 `campaignId` 로 보고해도 되나요?**
불가능합니다. 하나의 캠페인이 여러 매체에 분배되어 있고, **정산은 `allocationId` 단위의 단가 스냅샷** 기준으로 일어나기 때문입니다.

**Q3. 미션이 사라졌을 때(소진) 기존 유저의 완료 보고는 어떻게 되나요?**
`409 ALLOCATION_EXHAUSTED` 가 떨어집니다. 이 경우 해당 참여는 정산 대상이 되지 않으니, 매체 측에서도 유저에게 **대기/반려** 로 처리해야 합니다. 노출 직전/직후의 동시성 때문에 극소량은 불가피합니다.

**Q4. 가격(`price`, `unitCost`)은 변동되나요?**
`/missions` 응답 시점과 `/participations` 성공 시점의 단가는 동일함을 보장합니다(allocation 단가 스냅샷). 단, 그 사이에 어드민이 단가를 수정하는 경우 이후 **새로 생성되는 allocation** 에만 반영됩니다.

**Q5. 테스트용 샌드박스가 있나요?**
Staging 환경에서 별도의 `code`/`apiKey` 를 발급해 드립니다. 실제 정산에 영향을 주지 않습니다.

**Q6. CORS 로 브라우저에서 직접 호출해도 되나요?**
허용하지 않습니다. API Key 노출 위험이 있어 반드시 **서버 → 서버** 호출만 사용하세요.

---

## 9. 샘플 코드

### 9.1 Node.js (fetch)

```javascript
const BASE = "https://api.example.com";
const CODE = "gravity";
const API_KEY = process.env.PLATFORM_API_KEY;

async function fetchMissions() {
    const res = await fetch(`${BASE}/api/v1/media/${CODE}/missions`, {
        headers: { "X-API-KEY": API_KEY },
    });
    if (!res.ok) throw new Error(`missions failed: ${res.status}`);
    const { data } = await res.json();
    return data;
}

async function reportParticipation({ allocationId, userKey, txId, userIp }) {
    const res = await fetch(`${BASE}/api/v1/media/${CODE}/participations`, {
        method: "POST",
        headers: {
            "X-API-KEY": API_KEY,
            "Content-Type": "application/json",
            "X-Forwarded-For": userIp,
        },
        body: JSON.stringify({
            allocationId,
            externalUserKey: userKey,
            externalTransactionId: txId,
        }),
    });
    const body = await res.json();
    if (res.status === 201) return { ok: true, data: body.data };
    if (res.status === 409 && body.error?.code === "DUPLICATE_TX") {
        return { ok: true, data: null, duplicate: true };
    }
    return { ok: false, error: body.error };
}
```

### 9.2 PHP (curl)

```php
<?php
$base = "https://api.example.com";
$code = "gravity";
$apiKey = getenv("PLATFORM_API_KEY");

function report_participation($base, $code, $apiKey, $allocationId, $userKey, $txId) {
    $ch = curl_init("$base/api/v1/media/$code/participations");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            "X-API-KEY: $apiKey",
            "Content-Type: application/json",
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "allocationId" => $allocationId,
            "externalUserKey" => $userKey,
            "externalTransactionId" => $txId,
        ]),
        CURLOPT_TIMEOUT => 10,
    ]);
    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $json = json_decode($body, true);
    return ["status" => $status, "body" => $json];
}
```

### 9.3 Python (requests)

```python
import os, requests

BASE = "https://api.example.com"
CODE = "gravity"
API_KEY = os.environ["PLATFORM_API_KEY"]

def report(allocation_id, user_key, tx_id, user_ip=None):
    headers = {"X-API-KEY": API_KEY, "Content-Type": "application/json"}
    if user_ip:
        headers["X-Forwarded-For"] = user_ip
    r = requests.post(
        f"{BASE}/api/v1/media/{CODE}/participations",
        headers=headers,
        json={
            "allocationId": allocation_id,
            "externalUserKey": user_key,
            "externalTransactionId": tx_id,
        },
        timeout=10,
    )
    if r.status_code == 201:
        return {"ok": True, "data": r.json()["data"]}
    if r.status_code == 409 and r.json().get("error", {}).get("code") == "DUPLICATE_TX":
        return {"ok": True, "duplicate": True}
    return {"ok": False, "error": r.json().get("error")}
```

---

## 10. 변경 이력 (Changelog)

| 날짜 | 버전 | 내용 |
|------|------|------|
| 2026-04-16 | 1.0.0 | 최초 공개. `GET /missions`, `POST /participations`, Postback(HMAC) 규격 확정 |

---

## 11. 문의

- 기술 이슈: `X-Request-Id` + 요청/응답 본문과 함께 담당자에게 전달
- 키 재발급 / 화이트리스트 / 단가 협의: 담당자 이메일 채널
