# Distributors 도메인 — 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 총판 온보딩 플로우

```
[HQ-Admin]                     [API Server]                   [Cloudflare]         [D1]
   │                                │                              │                  │
   │── 1. 총판 생성 ──────────────>│                              │                  │
   │   { name, domain,             │                              │                  │
   │     commission_rate }          │                              │                  │
   │                                │── distributors INSERT ──────────────────────────>│
   │                                │                              │                  │
   │── 2. 도메인 연결 ────────────>│                              │                  │
   │   (총판이 DNS A/CNAME 설정)    │                              │                  │
   │                                │── ACME 챌린지 ──────────────>│                  │
   │                                │<── TLS 인증서 발급 ──────────│                  │
   │                                │── distributors.domain 저장 ──────────────────────>│
   │                                │                              │                  │
   │── 3. 테마 선택 ──────────────>│                              │                  │
   │   { preset_code,              │                              │                  │
   │     token_overrides,          │                              │                  │
   │     logo_url }                │                              │                  │
   │                                │── distributor_themes INSERT ─────────────────────>│
   │                                │                              │                  │
   │── 4. 상품 노출 범위 설정 ────>│                              │                  │
   │   [ product_ids + sale_prices ]│                              │                  │
   │                                │── distributor_products INSERT ────────────────────>│
   │                                │                              │                  │
   │── 5. DS-Admin 계정 발급 ─────>│                              │                  │
   │   { email, role: DS-Admin }   │                              │                  │
   │                                │── users INSERT + 초대 이메일 ─>│                │
   │                                │                              │                  │
   │<── 온보딩 완료 ──────────────│                              │                  │
```

### 온보딩 단계 요약
1. **총판 생성**: HQ가 기본 정보 입력 (이름, 수수료율)
2. **도메인 연결**: 총판이 DNS 설정 → 본사에서 ACME 인증 → TLS 자동 발급
3. **테마 선택**: 스타일 프리셋 갤러리에서 선택 + 커스텀 오버라이드
4. **상품 배정**: 진열할 상품 선택 + 판매가 초기 설정
5. **관리자 발급**: DS-Admin 이메일 초대 → 최초 로그인 → 비밀번호 설정

## 2. 멀티 도메인 라우팅 플로우

```
[브라우저]                      [Cloudflare Edge]              [Workers/Pages]      [D1/KV]
   │                                │                              │                  │
   │── HTTPS 요청 ────────────────>│                              │                  │
   │   Host: distributor_a.com      │                              │                  │
   │                                │── SNI/TLS 종단 ─────────────>│                  │
   │                                │                              │                  │
   │                                │                              │── Host 헤더 추출  │
   │                                │                              │   "distributor_a.com"
   │                                │                              │                  │
   │                                │                              │── KV 조회 ───────>│
   │                                │                              │   key: domain     │
   │                                │                              │<── distributor_id │
   │                                │                              │                  │
   │                                │                              │── 요청 컨텍스트에  │
   │                                │                              │   distributor_id  │
   │                                │                              │   주입            │
   │                                │                              │                  │
   │                                │                              │── 테마 로드 ─────>│
   │                                │                              │<── 테마 JSON ─────│
   │                                │                              │                  │
   │                                │                              │── SSR 렌더링      │
   │                                │                              │   (CSS Variables  │
   │                                │                              │    주입)           │
   │<── HTML + 테마 적용 ──────────│                              │                  │
```

### 라우팅 핵심 규칙
- **모든 요청**에 `distributor_id`가 컨텍스트에 주입됨
- 모든 DB 쿼리는 `distributor_id` 스코프 강제
- 미매핑 도메인 → 404 또는 기본 본사 페이지
- KV에 도메인 → distributor_id 매핑 캐시 (TTL: 1시간)

## 3. 테마 적용 플로우 (SSR)

```
[Next.js SSR]

1. 요청 수신 → distributor_id 확인
2. distributor_themes 조회 (KV 캐시 우선)
3. style_presets.tokens_json 로드 (기본 토큰)
4. token_overrides_json 병합 (전역 오버라이드)
5. page_overrides_json 병합 (현재 페이지용)
6. CSS Variables 생성:
   --color-primary: #FF6B35;
   --color-secondary: #333333;
   --font-heading: 'Noto Sans KR';
   --button-radius: 8px;
   ...
7. <style> 태그로 HTML <head>에 주입
8. 컴포넌트는 CSS Variables만 참조 → 테마 자동 반영
```

### 토큰 병합 우선순위
```
style_presets.tokens_json         (1순위 — 프리셋 기본)
  ← token_overrides_json          (2순위 — 총판 전역 오버라이드)
    ← page_overrides_json[page]   (3순위 — 페이지별 오버라이드)
```

### 테마 토큰 구조
```json
{
  "brand": {
    "name": "부스트샵",
    "logo_url": "https://cdn.../brandA/logo.svg",
    "favicon": "...",
    "support_email": "..."
  },
  "color": {
    "primary": "#FF5A3C",
    "secondary": "#222",
    "accent": "#FFB347",
    "background": "#FFF8F0",
    "surface": "#FFFFFF",
    "text": "#333333",
    "lnb-bg": "#2D2D2D",
    "lnb-text": "#FFFFFF",
    "lnb-active": "#FF6B35"
  },
  "typography": {
    "family-heading": "Pretendard",
    "family-body": "Pretendard",
    "scale": "1.0"
  },
  "shape": {
    "button-radius": "8px",
    "card-radius": "12px",
    "card-shadow": "0 2px 8px rgba(0,0,0,0.08)"
  },
  "layout": {
    "header": "compact",
    "hero": "carousel"
  },
  "copy": {
    "mission_word": "미션",
    "reward_word": "보상"
  }
}
```

## 4. 화이트라벨 적용 범위

| 항목 | 커스텀 범위 | 설정 위치 |
|------|------------|-----------|
| 로고 | 총판별 로고 이미지 (R2 업로드) | `distributor_themes.logo_url` |
| 파비콘 | 총판별 파비콘 | `distributor_themes.favicon_url` |
| 컬러 팔레트 | Primary, Secondary, Accent, Background, Surface, LNB 등 | 프리셋 + 오버라이드 |
| 폰트 | Heading, Body 폰트 패밀리 및 스케일 | 프리셋 + 오버라이드 |
| 레이아웃 | 헤더/히어로/상품그리드/푸터 슬롯 조합 | 프리셋 + 오버라이드 |
| 용어 | "미션", "보상" 등 UI 텍스트 치환 | `copy` 토큰 |
| 이메일 | 로고·브랜드명·컬러 적용 | 이메일 템플릿 치환 (P1) |
| PDF 영수증 | 동일 토큰 재사용 | 문서 렌더링 (P1) |

## 5. 총판 권한 제한

```
[총판이 할 수 있는 것]
  └── 재판매 가격(sale_price) 설정 ← 유일한 설정 권한

[총판이 할 수 없는 것]
  ├── 상품 생성/수정/삭제
  ├── 원가/단가 조회
  ├── 실참여 비율 조회/설정
  ├── 합성 로그 구분
  ├── 제한 정책 설정
  ├── 테마 생성 (HQ가 설정)
  ├── 미션 페이지 빌더 접근
  └── 매체 관리
```

## 6. 단가/판매가 구조

```
[HQ 원가(base_cost)] ─> [HQ 하한가(min_price)] ─> [총판 판매가(sale_price)]
                                                            │
                                                            ▼
                                                 [클라이언트 결제액]

총판 수익 = (sale_price - base_cost) x quantity - 수수료
```

## 7. 정산 플로우

```
[매월 2일 00:10]               [배치 Worker]                  [D1]
   │                                │                           │
   │── 정산 배치 시작 ─────────────>│                           │
   │                                │── 전월 주문 집계 ────────>│
   │                                │   (결제 확정분 매출)       │
   │                                │── 환불분 차감 ───────────>│
   │                                │── PG 수수료 계산 ────────>│
   │                                │── 본사 원가 차감 ────────>│
   │                                │── settlements INSERT ────>│
   │                                │   status='draft'          │
   │                                │                           │

[HQ-Admin]                     [API Server]
   │── 정산 확인 → 승인 ──────────>│── status='approved' ──>│
   │── 지급 처리 (수동) ──────────>│── status='paid' ──────>│
```

## 8. 총판 해지 플로우

1. HQ-Admin이 해지 요청
2. 도메인 라우팅 해제 (KV에서 매핑 삭제)
3. 미집행 주문 환불 정책에 따라 처리
4. 기 발행 로그는 **보존** (회계 증빙)
5. `distributors.status = 'suspended'` → 접근 차단
6. DS-Admin 계정 비활성화
