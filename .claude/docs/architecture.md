# 아키텍처 문서

> **최종 업데이트**: 2026-04-17

## 1. 시스템 개요

**셀프형 리워드 부스팅 플랫폼** — 본사-총판-광고주-참여자 구조의 멀티 테넌트 SaaS.

```
[참여자 웹] ──┐
[클라이언트]  ──┤
[총판 관리자] ──┼── Next.js (Cloudflare Pages) ── Workers API ── D1/KV/R2
[HQ 관리자]  ──┤
[매체 포탈]   ──┤
[리뷰어 포탈] ──┘
```

## 2. 기술 스택

| 레이어 | 기술 | 용도 |
|--------|------|------|
| Frontend | Next.js 16 + React 19 + TypeScript | SSR/CSR, App Router |
| Styling | Tailwind CSS 4 | 유틸리티 CSS |
| Backend | Cloudflare Workers (Node.js) | API, 스케줄러, 큐 핸들러 |
| ORM | **Drizzle ORM** (D1 어댑터) | 타입 안전 쿼리, 마이그레이션 |
| Database | Cloudflare D1 (SQLite) | 메인 스토리지 |
| Cache | Cloudflare KV | 설정, 블랙리스트, 페이지 캐시 |
| Real-time State | Cloudflare Durable Objects | 참여 카운터, 제한 판단 |
| File Storage | Cloudflare R2 | 이미지, 로그 아카이브, PDF |
| Message Queue | Cloudflare Queues | 비동기 작업 (알림, 집계, 합성 로그) |
| API 문서/테스트 | **Scalar** (OpenAPI UI) | API 문서 + 인라인 테스트 (`/admin/api-docs`) |
| Email | NCP Cloud Outbound Mailer | 트랜잭셔널 이메일 |
| Image Auth | Rocky 서버 (OpenCV) | 캡처 이미지 인증 (CF 트래픽 우회) |

## 3. 프로젝트 구조

```
self_marketing/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── (admin)/                # HQ 관리자 레이아웃 그룹
│   │   │   ├── products/           # 상품 관리
│   │   │   ├── orders/             # 주문 관리
│   │   │   ├── distributors/       # 총판 관리
│   │   │   ├── members/            # 회원 관리
│   │   │   ├── charge/             # 충전 관리
│   │   │   ├── media/              # 매체 관리
│   │   │   ├── reviewers/          # 리뷰어 관리
│   │   │   ├── notifications/      # 알림 관리
│   │   │   ├── analytics/          # 분석 대시보드
│   │   │   ├── ranking/            # 랭킹 추적
│   │   │   ├── mission-builder/    # 미션 페이지 빌더
│   │   │   └── settings/           # 시스템 설정
│   │   ├── (distributor)/          # 총판 관리자
│   │   ├── (client)/               # 클라이언트
│   │   ├── (landing)/              # 참여자 웹 랜딩
│   │   ├── (media-portal)/         # 매체 포탈
│   │   ├── (reviewer-portal)/      # 리뷰어 포탈
│   │   └── api/                    # API Routes
│   │       └── v1/
│   │           ├── hq/             # 본사 API
│   │           ├── ds/             # 총판 API
│   │           ├── client/         # 클라이언트 API
│   │           ├── app/            # 참여자 API
│   │           ├── media-portal/   # 매체 포탈 API
│   │           └── reviewer-portal/# 리뷰어 포탈 API
│   ├── lib/
│   │   ├── services/               # 비즈니스 로직 (도메인별)
│   │   │   ├── auth/
│   │   │   ├── product/
│   │   │   ├── order/
│   │   │   ├── participation/
│   │   │   ├── distributor/
│   │   │   ├── media/
│   │   │   ├── notification/
│   │   │   ├── ranking/
│   │   │   ├── reviewer/
│   │   │   ├── charge/
│   │   │   ├── mission-builder/
│   │   │   └── settlement/
│   │   ├── db/                     # Drizzle 스키마 + 마이그레이션
│   │   │   ├── schema/             # 도메인별 스키마 (auth.ts, products.ts 등)
│   │   │   ├── migrations/         # Drizzle 생성 마이그레이션
│   │   │   └── index.ts            # DB 클라이언트 초기화
│   │   ├── validators/             # Zod 스키마
│   │   ├── middleware/             # 인증, RBAC, 스코프 미들웨어
│   │   └── utils/                  # 유틸리티
│   │       ├── crypto.ts           # 암호화 (AES-GCM, SHA-256)
│   │       ├── jwt.ts              # JWT 발급/검증
│   │       └── response.ts         # 표준 응답 포맷
│   ├── components/                 # 공유 UI 컴포넌트
│   │   ├── ui/                     # 기본 UI (Button, Input, Card 등)
│   │   ├── layout/                 # 레이아웃 (Header, Sidebar, Footer)
│   │   ├── mission/                # 미션 참여 위젯
│   │   └── charts/                 # 차트 컴포넌트
│   ├── types/                      # TypeScript 타입 정의
│   └── workers/                    # Cloudflare Workers
│       ├── scheduler/              # 시간대 분배 스케줄러
│       ├── queue-handlers/         # 큐 핸들러
│       └── cron/                   # 정기 배치 (집계, 헬스체크)
├── migrations/                     # D1 마이그레이션 파일
├── public/                         # 정적 파일
├── .claude/                        # Claude Code 하네스
└── 리워드플랫폼_기획문서.md          # 원본 기획 문서
```

## 4. 서비스 간 통신 — Service Bindings

Next.js ↔ Workers, Workers ↔ Workers 간 통신은 **Service Bindings (RPC)** 사용.
- HTTP fetch 금지 → zero-latency RPC (같은 CF 네트워크 내)
- `wrangler.toml`에 바인딩 선언 → `env.WORKER_NAME.method()` 직접 호출

## 5. API 라우팅 기준

| 유형 | 위치 | 예시 |
|------|------|------|
| 프론트 CRUD | Next.js API Routes (`src/app/api/`) | 상품 조회, 주문 생성, 회원 관리 |
| 스케줄러/배치 | Cloudflare Workers (`src/workers/`) | 환급 일괄 이체, 포스팅 검증 |
| 큐 컨슈머 | Cloudflare Workers (`src/workers/`) | 알림 발송, 합성 로그 생성 |
| 외부 콜백 | Cloudflare Workers (`src/workers/`) | Rocky 서버 HMAC 콜백 |

## 6. Cloudflare 저장소 역할 분리

| 저장소 | 용도 | 특성 |
|--------|------|------|
| **D1** | 영속 비즈니스 데이터 (관계형) | ACID, SQL, 10GB 제한 |
| **KV** | 읽기 위주 설정/캐시 (eventual) | 초저지연 읽기, 쓰기 전파 ~60초 |
| **Durable Objects** | 실시간 원자적 카운터 (strong) | 단일 인스턴스 직렬화 |
| **R2** | 대용량 파일 | S3 호환, 용량 무제한 |
| **Queues** | 비동기 메시지 | 최소 1회 전달, Dead Letter |

## 7. 멀티 테넌트 아키텍처

```
요청 → Host 헤더 분석 → distributor_id 결정
                              ↓
                    모든 쿼리에 WHERE distributor_id = ? 강제
```

- **총판별 도메인**: DNS CNAME → Cloudflare Pages → SSR에서 Host 기반 테마/데이터 주입
- **매체 포탈**: 별도 경로, `media_id` 스코프 강제
- **리뷰어 포탈**: 별도 경로, `reviewer_id` 스코프 강제

## 8. 개발 도구

### API 문서 + 테스트 (Scalar)
- HQ 어드민 내 `/admin/api-docs` 경로에 **Scalar** OpenAPI UI 탑재
- OpenAPI 3.0 스펙 자동 생성 → Scalar UI에서 문서 조회 + API 호출 테스트
- Postman 없이 브라우저에서 바로 API 테스트 가능
- 구현 시점: Phase 1 후반

## 9. 캐싱 전략

| 레이어 | 기술 | 용도 | TTL |
|--------|------|------|-----|
| CDN | Cloudflare Pages/CF | 정적 에셋, SSR | 자동 |
| KV (Global) | Cloudflare KV | 미션 페이지, 블랙리스트, 설정/프리셋 | 1분~48시간 |
| Real-time | Durable Objects | 참여 카운터, 제한 판단 | 실시간 |
| Read Cache | D1 Global Read Replica | 집계 테이블, 이력 조회 | 자동 |

## 10. 데이터 생명주기

| 구분 | 기간 | 저장소 | 설명 |
|------|------|--------|------|
| Hot | 최근 3개월 | D1 + 인덱스 | 활성 조회 |
| Warm | 3~12개월 | D1 (읽기 전용) | 저빈도 조회 |
| Cold | 12개월+ | R2 (Parquet/JSON) | 아카이브 |

## 11. 성능 목표

| 지표 | 목표 |
|------|------|
| 미션 목록 API | p95 < 300ms |
| 참여 로그 조회 (10K행) | p95 < 800ms |
| 시간 분배 스케줄링 (1000건) | < 10초 |
| 합성 로그 생성 (10K건) | < 5초 |
| 미션 페이지 스냅샷 | p95 < 150ms |
| 이미지 인증 (업로드→결과) | p95 < 5초 |

## 12. 개발 단계 (로드맵)

> **현재**: Phase 1 ✅ 완료 (2026-04-17). Phase 2 웹 랜딩/매체 포탈/참여자 UI 진입 예정. 상세 이력은 [progress.md](./progress.md) 참조.

| Phase | 기간 | 목표 | 상태 |
|-------|------|------|------|
| 0 | 1~2주 | 준비: 저장소/CI, D1 스키마, NCP 설정 | ✅ 완료 |
| 1 | 8~10주 | **통합 어드민**: 인증/회원, 상품, 포인트/지갑, 충전 MVP, 주문·allocation, 매체 관리 개편, 클라이언트 화이트라벨, 미션 페이지 빌더(슬롯) | ✅ **완료** |
| 2 | 8~10주 | **프론트 시스템**: 총판·클라이언트 포탈(거의 완료), 매체 포탈(기초 완료), 웹 랜딩·미션 빌더 고급 모드(미진행) | 🔄 **부분 진행** |
| 3 | 10~14주 | **리워드 코어**: 합성 로그, 시간 분배, 참여 로직, 봇 감지, 이미지 인증, 리뷰어 포탈, **매체 포스트백 송신 Worker** | 🚫 구현 금지 |
| 4 | 6~8주 | 정밀화: 추가 어댑터, 전자세금계산서, 디자인 에디터 | — |
| 5 | 지속 | 이상 탐지, ML, 아카이빙 | — |
| Polish | 마감 | 알림 기초, 대시보드 실데이터 연결 | ⏳ 가장 마지막 |

**개발 순서 원칙**: ① 어드민(기반) → ② 프론트(유저) → ③ 리워드(핵심 복잡 로직)

> **기획서 원본 Phase 와의 차이**: Phase 2/3 에 속한 일부 항목(클라이언트 화이트라벨, 미션 페이지 빌더 슬롯 기반, allocation/참여 뼈대)이 Phase 1 단계에서 선행 개발됐다. 자세한 재분류는 progress.md 참조.
