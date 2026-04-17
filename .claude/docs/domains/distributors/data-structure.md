# Distributors 도메인 — 데이터 구조

> **최종 업데이트**: 2026-04-12

## 1. DB 스키마

### 1.1 `distributors` (총판)

```sql
CREATE TABLE distributors (
    distributor_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT NOT NULL,
    domain                TEXT UNIQUE,              -- 총판 커스텀 도메인
    theme_id              INTEGER NULL,              -- FK → distributor_themes.theme_id
    status                TEXT NOT NULL DEFAULT 'active',
                                                     -- active, suspended
    commission_rate       REAL NOT NULL DEFAULT 0,   -- 본사 정책용 수수료율 (%)
    contact_name          TEXT NULL,
    contact_email         TEXT NULL,
    contact_phone         TEXT NULL,
    business_number       TEXT NULL,                  -- 사업자등록번호
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX idx_distributors_domain ON distributors(domain);
```

### 1.2 `distributor_themes` (총판별 테마 설정)

```sql
CREATE TABLE distributor_themes (
    theme_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    distributor_id        INTEGER NOT NULL UNIQUE,   -- 1 총판 = 1 테마
    preset_code           TEXT NOT NULL,             -- FK → style_presets.preset_code
    token_overrides_json  TEXT NULL,                 -- JSON: 프리셋 위에 덮는 전역 커스텀 토큰
    page_overrides_json   TEXT NULL,                 -- JSON: 페이지별 오버라이드
                                                     -- { "login": {...}, "signup": {...}, "mission-participate": {...} }
    logo_url              TEXT NULL,                 -- R2 업로드 URL
    favicon_url           TEXT NULL,
    custom_css            TEXT NULL,                 -- 고급 사용자용 raw CSS (P2)
    published_at          TEXT NULL,                 -- NULL이면 미적용 (draft)
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (distributor_id) REFERENCES distributors(distributor_id)
);

CREATE INDEX idx_dt_preset ON distributor_themes(preset_code);
```

### 1.3 `style_presets` (스타일 프리셋)

```sql
CREATE TABLE style_presets (
    preset_code           TEXT PRIMARY KEY,          -- MINIMAL_LIGHT, BRAND_ORANGE, ...
    display_name          TEXT NOT NULL,
    thumbnail_url         TEXT NULL,                 -- 갤러리 썸네일 이미지 URL
    tokens_json           TEXT NOT NULL,             -- JSON: 전체 디자인 토큰
    is_system             INTEGER NOT NULL DEFAULT 1, -- 시스템 제공 = 1, 사용자 생성 = 0
    sort_order            INTEGER DEFAULT 0,
    status                TEXT NOT NULL DEFAULT 'active',
                                                     -- active, hidden
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 1.4 `distributor_products` (총판별 판매 상품)

> Products 도메인과 공유. 참조: [products/data-structure.md](../products/data-structure.md)

```sql
CREATE TABLE distributor_products (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    distributor_id        INTEGER NOT NULL,
    product_id            INTEGER NOT NULL,
    sale_price            REAL NOT NULL,            -- 총판 판매가 (>= products.min_price)
    is_visible            INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(distributor_id, product_id)
);
```

## 2. 주요 관계

```
distributors (1) ──── distributor_themes (1:1)
distributor_themes ──> style_presets (n:1, via preset_code)
distributors (1) ──< distributor_products >── (1) products
distributors (1) ──< orders
distributors (1) ── time_distribution_policies (n:1, optional)
distributors (1) ──< settlements
```

## 3. 테마 토큰 JSON 구조

### 3.1 `tokens_json` (style_presets)

```json
{
  "color": {
    "primary": "#FF6B35",
    "secondary": "#333333",
    "accent": "#FFB347",
    "background": "#FFF8F0",
    "surface": "#FFFFFF",
    "text": "#333333",
    "text-muted": "#888888",
    "lnb-bg": "#2D2D2D",
    "lnb-text": "#FFFFFF",
    "lnb-active": "#FF6B35",
    "header-bg": "#FFFFFF",
    "footer-bg": "#F5F5F5"
  },
  "typography": {
    "family-heading": "Noto Sans KR",
    "family-body": "Noto Sans KR",
    "scale": "1.25",
    "weight-heading": "700",
    "weight-body": "400"
  },
  "shape": {
    "button-radius": "8px",
    "card-radius": "12px",
    "input-radius": "6px",
    "card-shadow": "0 2px 8px rgba(0,0,0,0.08)"
  },
  "layout": {
    "header": "compact",
    "hero": "carousel",
    "product-grid": "3-col",
    "footer": "minimal"
  },
  "copy": {
    "mission_word": "미션",
    "reward_word": "보상",
    "point_word": "포인트"
  }
}
```

### 3.2 `page_overrides_json` (distributor_themes)

```json
{
  "login": {
    "background-image": "/uploads/login-bg.jpg",
    "logo-position": "center",
    "layout": "centered-card"
  },
  "signup": {
    "background": "#F5F5F5",
    "layout": "split-panel"
  },
  "mission-participate": {
    "primary": "#FF4500",
    "cta-button-color": "#FF4500"
  },
  "main": {
    "hero": "static-banner"
  }
}
```

### 3.3 토큰 병합 순서

```
1. style_presets.tokens_json          — 프리셋 기본값
2. distributor_themes.token_overrides_json  — 총판 전역 오버라이드
3. distributor_themes.page_overrides_json[current_page]  — 페이지별 오버라이드
```

- 깊은 병합(deep merge): 하위 키만 오버라이드, 나머지 유지
- `null` 값은 해당 키 제거 (상위 값 사용)

## 4. API 엔드포인트

### 4.1 HQ API — 총판 관리 (`/v1/hq/distributors`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/hq/distributors` | 총판 목록 | HQ-Admin |
| `POST` | `/v1/hq/distributors` | 총판 생성 | HQ-Admin |
| `GET` | `/v1/hq/distributors/{id}` | 총판 상세 (테마 포함) | HQ-Admin |
| `PATCH` | `/v1/hq/distributors/{id}` | 총판 수정 | HQ-Admin |
| `POST` | `/v1/hq/distributors/{id}/suspend` | 총판 정지 | HQ-Admin |

### 4.2 HQ API — 테마 관리

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/hq/style-presets` | 프리셋 갤러리 목록 | HQ-Admin |
| `GET` | `/v1/hq/distributors/{id}/theme` | 총판 테마 조회 | HQ-Admin |
| `PUT` | `/v1/hq/distributors/{id}/theme` | 테마 설정 (프리셋 선택 + 오버라이드) | HQ-Admin |
| `POST` | `/v1/hq/distributors/{id}/theme/publish` | 테마 배포 (캐시 퍼지) | HQ-Admin |
| `POST` | `/v1/hq/distributors/{id}/theme/preview` | 미리보기 URL 발급 | HQ-Admin |

### 4.3 HQ API — 도메인 관리

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `POST` | `/v1/hq/distributors/{id}/domain` | 도메인 등록 + ACME 인증 | HQ-Admin |
| `DELETE` | `/v1/hq/distributors/{id}/domain` | 도메인 연결 해제 | HQ-Admin |
| `GET` | `/v1/hq/distributors/{id}/domain/status` | 도메인/TLS 상태 확인 | HQ-Admin |

### 4.4 DS API — 총판 관리자 (`/v1/ds`)

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| `GET` | `/v1/ds/products` | 진열 가능 상품 목록 | DS-Admin |
| `PATCH` | `/v1/ds/products/{id}/price` | 판매가 설정 (**유일한 설정 권한**) | DS-Admin |
| `GET` | `/v1/ds/orders` | 주문 조회 (본인 총판 스코프) | DS-Admin |
| `GET` | `/v1/ds/orders/{id}/logs` | 참여 로그 (합성 포함, 구분 불가) | DS-Admin |
| `GET` | `/v1/ds/settlements/current` | 현재 정산 현황 | DS-Admin |
| `POST` | `/v1/ds/charge-requests` | 총판 충전 요청 | DS-Admin |
| `GET` | `/v1/ds/charge-requests` | 충전 요청 목록 | DS-Admin |
| `GET` | `/v1/ds/wallet/balance` | 지갑 잔액 | DS-Admin |
| `GET` | `/v1/ds/wallet/ledger` | 원장 내역 | DS-Admin |
| `GET` | `/v1/ds/tax-invoices` | 세금계산서 목록 | DS-Admin |

## 5. 비즈니스 규칙 및 제약 조건

### 도메인 관리
- 1 총판 = 1 커스텀 도메인 (UNIQUE 제약)
- DNS 설정은 총판이 직접 수행 (A/CNAME → 본사 지정 IP/호스트)
- TLS 인증서: Let's Encrypt ACME 자동 발급
- 도메인 매핑은 **KV에 캐시** (TTL 1시간), 변경 시 즉시 퍼지

### 테마
- 1 총판 = 1 테마 (`UNIQUE(distributor_id)`)
- 프리셋 선택 필수 (`preset_code NOT NULL`)
- `published_at`이 NULL이면 미적용 (draft 상태)
- 테마 배포 시 KV 캐시 퍼지 → 즉시 반영

### 총판 권한 제한
- 총판은 **재판매 가격(sale_price) 설정만 가능**
- `sale_price` >= `products.min_price` 필수
- 원가, 실참여 비율, 합성 로그 구분, 제한 정책 등은 **HQ 전용**
- 총판/클라이언트 API 응답에서 `is_synth`, `fulfillment_ratio` 등 내부 필드 제거

### 정산
- 월 배치: 매월 2일 00:10
- 포함: 결제 확정분 매출, 환불분 차감, PG 수수료, 본사 원가, 부가세
- 상태: `draft → approved(HQ) → paid`
- 지급: 계좌이체 (수동) / PG 자동지급 (P1)

### 해지
- 도메인 라우팅 해제, 미집행 주문 환불 정책 적용
- 기 발행 로그는 보존 (회계 증빙)
- `status = 'suspended'` → 모든 접근 차단
