# API 설계 가이드라인

> **최종 업데이트**: 2026-04-15

## 0B. 2026-04-15 (2차) 미션/참여/정산 엔드포인트

### 외부 매체용 (X-API-KEY)

| Method | Path | 설명 |
|--------|------|------|
| GET  | `/api/v1/media/:code/missions` | 참여 가능한 미션(allocation) 리스트. `orders.status='running'` + allocation 잔여>0 + 실행기간 유효 + `media_product_settings.api_enabled=1` |
| POST | `/api/v1/media/:code/participations` | 참여 1건 통지. body: `{ allocationId, externalUserKey?, externalTransactionId?, rawPayload? }`. `(media_id, external_transaction_id)` 유니크 → 재통지 멱등 |

미션 응답 단위 = allocation. 각 항목에 `allocationId, campaignId(=order.id), campaignCode, title, price, remainingQuantity, startDate, endDate, fields` 포함.

### HQ 집계

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/v1/hq/orders/:id/media-summary` | 주문의 매체별 allocation + 진행률 + `totalCost = consumed * unit_cost` |
| GET | `/api/v1/hq/media-sources/settlement?mediaId=&from=&to=` | 매체별 참여수·총 비용 (finance_ops 권한 포함) |
| GET | `/api/v1/hq/media-sources/:id/missions-preview` | HQ 에서 외부 미션 리스트 응답 미리보기 |

### 주문 실행기간 필드

- `POST /api/v1/client/orders`, `PATCH /api/v1/hq/orders/:id` body 에 `startDate`, `endDate` (ISO date, optional) 지원
- null 허용: `startDate` null = 즉시 시작, `endDate` null = 무기한

## 0. 2026-04-15 신규/변경 엔드포인트

### 매체 × 상품 분배

| Method | Path | 설명 |
|--------|------|------|
| GET  | `/api/v1/hq/products/:id/media-mappings` | 상품의 매체 분배 매핑 조회 |
| PUT  | `/api/v1/hq/products/:id/media-mappings` | 매핑 일괄 교체 (활성 weight 합계 100 강제) |
| GET  | `/api/v1/hq/media-sources/:id/linked-products` | 매체에 연결된 상품 목록 (read-only) |

### (매체, 상품) 포스트백 페이로드

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/v1/hq/media-sources/:id/payload-fields?productId=N` | (매체, 상품) 조합 페이로드 필드 조회 |
| PUT | `/api/v1/hq/media-sources/:id/payload-fields` | 페이로드 필드 일괄 교체 (body: `{productId, fields}`) |

### 매체 × 세부유형 설정 (키 변경)

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/v1/hq/media-sources/:id/product-settings` | 세부유형별 단가·설정 조회 |
| PUT | `/api/v1/hq/media-sources/:id/product-settings` | 일괄 교체 (`setting` 배열, 입력에 없는 sub_type_code 는 삭제) |

body: `settings: [{ subTypeCode, productTypeCode, apiEnabled, sortMethod, dailyMaxParticipation, rejoinLimitDays, unitPrice }]`

### 전체 유저 검색 (담당자 셀렉터용)

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/v1/hq/users/search?q=...&limit=20` | 이름/이메일 LIKE. **2자 이상** 필수, 빈 쿼리 → `[]` 반환 |
| GET | `/api/v1/hq/users/search?ids=1,2,3` | 특정 ID 하이드레이션 (UserSearchSelect 초기 표시용) |

응답: `[{ id, email, name, role }]`. `role` 필터 없음 (모든 유저 대상, internal+external).

### 401 복귀 로직 (returnTo)

- `apiFetch` 가 401 받으면 `localStorage` 토큰 삭제 + 현재 경로를 `?returnTo=<path>` 로 달고 로그인 페이지로 이동
- 로그인 성공 시 `returnTo` 가 안전한 내부 경로(`/` 시작 + `//` 차단)면 그 경로로 복귀, 아니면 기본 대시보드
- 적용: `/login`, `/distributor/login`, `/client/login`
- 리다이렉트 루프 방지: 이미 로그인 페이지면 재이동 X

### PATCH with code field (cascade)

| Method | Path | 비고 |
|--------|------|------|
| PATCH | `/api/v1/hq/product-types/:id` | `code` 필드 지원 — 변경 시 참조 테이블 자동 UPDATE |
| PATCH | `/api/v1/hq/sub-types/:id` | 동일 |
| PATCH | `/api/v1/hq/media-sources/:id` | `code` 지원 (참조 없음 — 단순 변경) |

- 중복 체크 실패 시: `CODE_EXISTS` / 400
- DELETE 가 참조 있으면 `IN_USE` / 400 (상세 메시지 포함)

### 코드 regex 통일

모든 `code` 필드: `^[A-Za-z0-9][A-Za-z0-9_-]*$` (영문/숫자/_/-)



## 1. 기본 규칙

- REST + JSON
- 버저닝: `/v1/*`
- 모든 응답에 `request_id` 포함
- 에러 응답 표준: `{ "error": { "code": "ERROR_CODE", "message": "설명" } }`
- 날짜: ISO 8601 (`2026-04-12T09:00:00Z`)

## 2. URL 구조

```
/v1/{scope}/{resource}[/{id}][/{sub-resource}]
```

### 스코프별 경로
| 스코프 | 경로 | 인증 | 대상 |
|--------|------|------|------|
| HQ 관리자 | `/v1/hq/*` | JWT + RBAC (HQ-Admin, HQ-Ops, Finance-Ops, RV-Ops) | 본사 전용 |
| 총판 관리자 | `/v1/ds/*` | JWT + distributor_id 스코프 | 총판 데이터만 |
| 클라이언트 | `/v1/client/*` | JWT + client_id 스코프 | 본인 데이터만 |
| 참여자 웹 | `/v1/app/*` | JWT (짧은 수명) | 참여 관련 |
| 매체 포탈 | `/v1/media-portal/*` | JWT + media_id 스코프 | 본인 매체만 |
| 리뷰어 포탈 | `/v1/reviewer-portal/*` | JWT + reviewer_id 스코프 | 본인만 |
| 매체 Webhook | `/v1/media/{media_id}/webhook` | HMAC-SHA256 | 시스템 간 |

## 3. HTTP 메서드

| 메서드 | 용도 | 멱등성 |
|--------|------|--------|
| GET | 조회 | O |
| POST | 생성, 액션 | X |
| PATCH | 부분 수정 | O |
| PUT | 전체 교체 | O |
| DELETE | 삭제 | O |

## 4. 응답 코드

| 코드 | 의미 | 사용 |
|------|------|------|
| 200 | 성공 | 조회, 수정 |
| 201 | 생성됨 | POST 생성 |
| 204 | 내용 없음 | DELETE |
| 400 | 잘못된 요청 | 검증 실패 |
| 401 | 인증 필요 | 토큰 없음/만료 |
| 402 | 결제 필요 | 크레딧 부족 (`INSUFFICIENT_CREDIT`) |
| 403 | 권한 없음 | 스코프 위반, 역할 부족 |
| 404 | 찾을 수 없음 | 리소스 없음 |
| 409 | 충돌 | 중복, 상태 불일치 |
| 429 | 요청 초과 | Rate limit |
| 500 | 서버 오류 | 내부 에러 |

## 5. 페이지네이션

```json
{
  "data": [...],
  "pagination": {
    "total": 250,
    "page": 1,
    "per_page": 20,
    "total_pages": 13
  }
}
```

- 쿼리: `?page=1&per_page=20`
- 기본: `per_page=20`, 최대: `100`

## 6. 필터링

```
GET /v1/hq/orders?status=running&from=2026-04-01&to=2026-04-12&distributor_id=5
```

- 날짜: `from`, `to` (ISO 8601)
- 상태: `status` (comma-separated for multiple)
- 정렬: `sort=created_at&order=desc`

## 7. 인증

### JWT 구조
```json
{
  "sub": "user_id",
  "role": "hq_admin|ds_admin|client|end_user|media_user|reviewer|finance_ops|rv_ops",
  "scope": {
    "distributor_id": 5,
    "media_id": null,
    "reviewer_id": null
  },
  "permissions": ["charge.payment_confirm", "charge.invoice_issue", "charge.approve"],
  "iat": 1744444800,
  "exp": 1744448400
}
```

### Rate Limit
| 역할 | 분당 제한 |
|------|-----------|
| HQ-Admin | 300 |
| DS-Admin | 200 |
| Client | 100 |
| End-User | 60 |
| Media-User | 100 |
| Reviewer | 60 |

## 8. 민감 데이터 비노출 규칙

**절대 외부 응답에 포함하지 않는 필드:**
- `is_synth` (합성 여부)
- `synth_seed`
- `fulfillment_ratio` (실참여율)
- `real_quota`, `synth_quota`
- `participations_real`, `participations_synth` (매체/총판 응답)
- 리뷰어 `real_name_enc`, `bank_account_enc`, `resident_id_hash`

## 9. 파일 다운로드

- 서명 URL 방식: `GET /v1/.../download` → `{ "download_url": "https://r2.../signed?token=..." }`
- TTL: 5분
- 1회성 (사용 후 무효화 옵션)

## 10. 주요 API 엔드포인트 목록

상세는 [기획 문서](../../리워드플랫폼_기획문서.md) 6장 참조.

### HQ API (약 80+ 엔드포인트)
- 상품 CRUD, 미션 타입 관리
- 주문 관리, fulfillment 조정
- 회원/총판/매체/리뷰어 관리
- 충전 3단계 체크
- 알림 채널/규칙/템플릿
- 랭킹 추적 관리
- 미션 페이지 빌더
- 분석 대시보드

### 총판/클라이언트/참여자/매체/리뷰어 API
- 각 스코프별 제한된 API 제공
- 상세는 기획 문서 6.2~6.6A 참조
