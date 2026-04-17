# 개발 진행 상황

> **최종 업데이트**: 2026-04-17
> Phase 구분은 기획서 원본이 아니라 **실제 진행 기준**으로 정리. 원본 기획서의 Phase 2/3 일부가 Phase 1 에서 선행 개발됐다.

## Phase 현황 요약

| Phase | 상태 | 범위 |
|-------|------|------|
| **Phase 1 — 통합 어드민 기반 구축** | ✅ **완료 (2026-04-17)** | 인증·회원·상품·주문·포인트/지갑·충전 MVP·매체 관리 개편·클라이언트 화이트라벨·미션 페이지 빌더(슬롯)·allocation/참여 뼈대 |
| **Phase 2 — 프론트 시스템** | 🔄 **부분 진행 중** (매체/총판/클라이언트 포탈 UI 상당수 완료) | 웹 랜딩 페이지, 매체 포탈 UI, 총판·클라이언트 포탈, 미션 빌더 고급 모드 |
| **Phase 3 — 리워드 코어** | 🚫 구현 금지 | 합성 로그, 시간 분배, 참여 로직, 봇 감지, 이미지 인증, 리뷰어 포탈, **매체 포스트백 송신 Worker** |
| **최종 마감 (Polish)** | ⏳ 가장 마지막 | 알림 기초, 대시보드 실데이터 연결 |

## Phase 1 완료 항목 (23)

### 🏗️ 인프라 · 공통
1. **인프라**: Cloudflare D1 + KV + R2, Drizzle ORM, wrangler.jsonc
2. **공통 유틸**: 표준 응답, AES-256-GCM 암호화, PBKDF2 비밀번호, JWT, ULID

### 🔐 인증 · 회원 · 권한
3. **인증 (auth)**: 회원가입 → 이메일 인증 → 로그인 → 토큰 갱신, RBAC 미들웨어
4. **HQ 어드민 UI**: 사이드바, 헤더, 로그인, 대시보드, 디자인 토큰(Stripe 기반)
6. **회원 관리 (members)**: 외부 회원 + 내부 직원 분리 관리, 초대/수정/정지
10. **회원/직원 분리 + 권한**: permissionsJson 기반 메뉴 오버라이드

### 📦 상품 · 동적 필드
5. **상품 관리 (products)**: 대분류/세부유형/상품/동적필드 CRUD, 어드민 UI
15. **동적 필드 시스템**: 그룹핑(product_field_groups), 스텝위저드 렌더, MISSION_OPTIONS/TAGS/ADDRESS/IMAGE/MULTI_SELECT 타입, 조건부 노출

### 🏢 총판 · 클라이언트 (원래 Phase 2 에서 선행)
9. **총판 관리 (distributors)**: 총판 CRUD + ds_admin 자동생성 + 상품 단가 양방향 설정
14. **클라이언트 화이트라벨** ⚡ *Phase 2 선행*: 11슬롯 페이지 템플릿(6 variant), 11블록 대시보드, 메뉴 커스터마이즈, 슬롯/블록별 컬러, 반응형
22. **레이아웃 너비 분리 (2026-04-16)**: Root `max-w` 제거 → 각 영역 shell 내부 wrapper. HQ 1720px / 총판·클라이언트·매체포탈 1440px

### 💰 포인트 · 충전
8. **포인트/지갑 + 충전 MVP (charge)**: 충전 요청 3-check, append-only 원장, 세금계산서

### 📑 주문 · Allocation (원래 Phase 3 참여/정산 뼈대 선행)
7. **주문 관리 (orders)**: 스키마(orders, order_field_values), 주문 서비스 기초
12. **주문 allocation + 참여/정산** ⚡ *Phase 3 뼈대 선행*: order_media_allocations(weighted 분배+unit_cost 스냅샷), media_participations(append-only), 미션 리스트/참여/정산 API
20. **주문 allocation 일수량 기준 재설계** ⚡ *Phase 3 시간 분배 일부*: dailyQuantity × fulfillment% × weight% 배분, start/end 스냅샷, real_quota/synth_quota 동시 갱신
21. **주문 관리 대규모 개편**: 페이지 크기 선택(20~500), URL 기반 page 지속, 체크박스+일괄 승인 API, 세부유형 필터, 취소시 환불 안내, 참여 로그 모달+CSV(순번 표시)

### 📡 매체 (기획서 Phase 1 "기초"를 넘어 대규모 개편까지)
11. **매체 관리 (media) 대규모 개편** ⚡ *기초 범위 초과*: product_media_mappings(M:N weighted), media_payload_fields(static/computed/from_product_field), 포스트백 테스트 발송, 미션 리스트 API, operation_mode(self/partner), manager_user_id FK
19. **매체 미션 리스트 필드 빌더** ⚡ *Phase 2 매체 포탈 선행*: `media_mission_fields` (포스트백과 동일 패턴), 전역/상품별 override, 20개 computed 카탈로그
23. **매체 순서 드래그앤드롭 (2026-04-16)**: `media_sources.sort_order` + reorder API + native HTML5 DnD, 저장 실패 시 롤백

### 🎨 미션 페이지 빌더 (원래 Phase 2 에서 선행)
16. **미션 페이지 빌더 (slot 기반)** ⚡ *Phase 2 선행*: 3층 분리(슬롯/템플릿/테마), 버전 스냅샷
17. **미션 시작 방식 (entry methods)** ⚡ *Phase 2 선행*: 카탈로그 CRUD + 상품별 가중치 비율 + 가중치 랜덤 선택 + 스킴/Fallback 오픈 유틸
18. **미션 페이지 빌더 확장** ⚡ *Phase 2 선행*: v2 스킨 시더 7종, 2단 안내 카드, 슬롯 그룹핑, COLOR/SELECT 타입, 테마 프리셋 18종, 미리보기 페이지 + 바텀시트, IMAGE 업로드

### 📣 공지 · FAQ
13. **공지/FAQ**: audience 기반(distributor/client), HQ→총판 복사

---

## 미션 페이지 빌더 상세 (2026-04-15~16 완료)

슬롯 기반 축소판(기획서 4.11/8B의 블록 조합 설계는 Phase 2 고급 모드로 확장 예정). **3층 분리** — 콘텐츠(슬롯) / 구조(템플릿) / 디자인(테마).

- **DB 스키마** (`schema/mission-pages.ts`, migration `0029_mission_pages.sql`): mission_page_templates(slot_schema_json), mission_page_themes(config_json), mission_pages(slots_json + theme_override_json + status draft/published/archived + current_version), mission_page_versions(append-only 스냅샷)
- **Service** (`services/mission-pages/mission-page.service.ts`): 템플릿/테마 목록, 페이지 CRUD, publish(버전 스냅샷 + current_version 증가), rollback(스냅샷 복원 후 재publish), listVersions
- **HQ API**: `/api/v1/hq/mission-pages` (목록/생성), `/[id]` (상세/수정/삭제), `/[id]/publish`, `/templates`, `/themes`
- **UI**: `/mission-pages` 목록, `/mission-pages/new`, `/mission-pages/[id]` — MissionPageEditor(슬롯 편집) + MissionPageRenderer(슬롯+테마 합성)
- **시드**: `seed-mission-pages.sql` — QUIZ / CAPTURE_VERIFY 미션 타입별 템플릿·테마 기본값

## 폐기된 작업 (재설계로 불필요)

- ~~**주문 생성 폼 (HQ 관리자용 UI)**~~ — **클라이언트가 직접 주문**하는 구조로 확정. `/api/v1/client/orders` (POST) 실제 구현 완료. HQ 어드민 주문 생성 UI 불필요. HQ API 는 승인·수정·조회 용도로 유지.

## Phase 2 — 프론트 시스템 (부분 진행)

### ✅ Phase 2 이미 진행된 것

#### 매체 포탈 UI — 기초 완료 (~40%)
- `/media-portal/login`, `/media-portal/` (메인 대시보드), `/media-portal/report`, `/media-portal/api-docs`
- `MediaPortalShell.tsx` 공용 레이아웃
- API: `/api/v1/media-portal/me`, `/api/v1/media-portal/stats`

#### 총판 포탈 UI — 거의 전체 (~85%)
- login / dashboard / charge / wallet (+ `[clientId]` 상세) / orders / products / members (+ `[id]/pricing`) / notices / faqs / profile
- `DistributorShell.tsx` 공용 레이아웃
- **미구현**: 매체 관리, 분석/랭킹

#### 클라이언트 포탈 UI + API — 거의 전체 (~90%)
- **UI**: login / signup / dashboard / charge / wallet / orders (+ `[id]`) / products (+ `[id]`) / notices / faqs / profile
- **API** (`/api/v1/client/*`): charges (+ `[id]`) / balance / credit-ledger / tax-invoices / products (+ `[id]`) / **orders (생성·조회·취소)** / product-types / profile (+ upload) / order-files / notices / faqs / distributor
- **클라이언트 직접 발주 플로우 실제 구현 완료**

#### 미션 페이지 미리보기
- `/preview/mission-pages/[id]` — 단독 미리보기 페이지

### ⏳ Phase 2 남은 것 (다음 진행 대상)

1. **참여자 웹 랜딩** — 외부 진입 페이지 (예: `/m/[scheme]/[page]`), 참여 동작 플로우. **미구현**
2. **매체 포탈 확장** — 미션 리스트, 참여 상세, 포스트백 테스트 UI, 정산 대시보드, 포탈 회원 관리
3. **총판 포탈 확장** — 매체 관리, 분석/랭킹 (요청 시)
4. **미션 페이지 빌더 고급 모드** — 블록 조합형 (기획서 4.11/8B)

## Phase 3 — 리워드 코어

- 합성 로그 생성 (결정성 시드 기반)
- 시간대 분배 스케줄러
- 참여 로직 (제한 정책·로직 체인)
- 봇 감지 (12가지 신호 점수)
- 이미지 인증 (Rocky 서버 연동)
- 리뷰어 포탈 (가입·배정·제출·검수·환급)
- **매체 포스트백 송신 Worker**: 참여 완료 시 Queues 트리거 → `media_payload_fields` 기반 페이로드 구성 → HMAC 서명 → 외부 매체 API 호출 → 로그 기록

## 최종 마감 (Polish — 가장 마지막)

- **알림 기초**: 이메일/웹푸시/인앱 채널 기본 발송 로직
- **대시보드 실데이터 연결**: HQ 어드민 통계 카드 4개 (총 회원/주문/충전/매체 등) placeholder → 실시간 집계
