# CLAUDE.md

> **최종 업데이트**: 2026-04-17

## 프로젝트 지침

- 사용자를 **"태훈님"** 이라고 부를 것
- **모든 응답은 한국어**로 작성
- 코드(변수명, 함수명, 주석)는 **영어** 사용
- 기술 용어는 영어 그대로 (Controller, Service, Migration, Workers 등)
- 속도보다 **정확성**을 우선

## 현재 개발 단계

- **Phase 1 — 통합 어드민 기반 구축** ✅ **완료** (2026-04-17 기준, 항목 23개)
- **Phase 2 — 프론트 시스템** 🔄 **부분 진행 중**
  - ✅ 완료: 매체 포탈 기초(~40%) / 총판 포탈(~85%) / 클라이언트 포탈(~90%, 주문 생성 API 포함) / 미션 페이지 미리보기
  - ⏳ 남은 것: 참여자 웹 랜딩, 매체 포탈 확장(미션 리스트·포스트백 테스트 UI·정산), 미션 빌더 고급 모드
- **Phase 3 — 리워드 코어** (합성 로그, 시간 분배, 참여 로직, 봇 감지, 이미지 인증, 리뷰어 포탈, **매체 포스트백 송신 Worker**) → 지금 구현 금지
- **최종 마감 (Polish)** — 알림 기초, 대시보드 실데이터 연결 → Phase 2/3 이후
- 상세 이력·Phase 2 세부 현황: [.claude/docs/progress.md](.claude/docs/progress.md)

## 기술 스택 (확정)

| 영역 | 기술 |
|------|------|
| 프론트엔드 | Next.js 16 + React 19 + TypeScript |
| 스타일링 | Tailwind CSS 4 |
| 백엔드 API | Node.js (Cloudflare Workers) |
| DB | Cloudflare D1 (SQLite) + **Drizzle ORM** |
| 캐시/상태 | Cloudflare KV + Durable Objects |
| 파일/큐 | Cloudflare R2 + Queues |
| 이메일 | NCP Cloud Outbound Mailer |
| 배포 | Cloudflare Pages (프론트) + Workers (API) |

## 핵심 명령어

```bash
npm run dev                        # Next.js 개발 서버 (포트 3001)
npm run build                      # 프로덕션 빌드
npm run lint                       # ESLint 검사
npx wrangler dev                   # Workers 로컬 개발
npx drizzle-kit generate           # Drizzle 마이그레이션 생성
npx wrangler d1 migrations apply   # D1 마이그레이션 적용
npx wrangler deploy                # Workers 배포
```

## 핵심 규칙 (요약)

상세와 예시는 `.claude/rules/` · `.claude/docs/coding-standards.md` · `.claude/docs/architecture.md` 에서 관리. 아래는 매 대화에서 반드시 지켜야 할 룰 요약.

| 규칙 | 내용 | 상세 |
|------|------|------|
| DB 접근 | Drizzle ORM 전용 (로우 SQL 금지, `sql` 템플릿 리터럴만 허용) | [rules/code-style.md §8](.claude/rules/code-style.md) |
| Workers 통신 | Service Bindings (HTTP fetch 금지) | [rules/code-style.md §9](.claude/rules/code-style.md) |
| Append-Only 원장 | `*_ledger`, `*_logs` 에 UPDATE/DELETE 금지. 잔액은 `SUM(amount)` | [rules/api-design.md §5](.claude/rules/api-design.md) |
| 스코프 강제 | 비-HQ API는 모든 쿼리에 `distributor_id`/`media_id` WHERE 강제 | [rules/api-design.md §1](.claude/rules/api-design.md) |
| 민감 데이터 비노출 | `is_synth`, `fulfillment_ratio`, 리뷰어 PII 외부 응답 제거 | [rules/api-design.md §2](.claude/rules/api-design.md) |
| 민감 정보 암호화 | 리뷰어 실명/주민/계좌/예금주 → AES-256-GCM (Workers Secrets) | [docs/coding-standards.md](.claude/docs/coding-standards.md) |
| 색상 하드코딩 금지 | `bg-[#XXX]` / Tailwind 기본색 직접 사용 금지. CSS Variables 매핑만 | [docs/design.md](.claude/docs/design.md) |
| Thin Route / Thick Service | Route는 검증+위임만. 로직은 `lib/services/` | [rules/code-style.md §1](.claude/rules/code-style.md) |
| 입력 검증 | Zod 스키마 필수 | [rules/api-design.md §6](.claude/rules/api-design.md) |
| 감사 로그 | fulfillment 변경 / PII 복호화 / 포인트 조정 / 충전·환급 승인 | [rules/api-design.md §7](.claude/rules/api-design.md) |

## Cloudflare 저장소 역할 분리 (잘못된 저장소 사용 금지)

| 저장소 | 용도 | 예시 |
|--------|------|------|
| **D1** | 영속 비즈니스 데이터 (관계형) | 회원, 상품, 주문, 원장, 충전 |
| **KV** | 읽기 위주 설정/캐시 (eventual) | 세션, 총판 설정, 프리셋, 인증 토큰 |
| **Durable Objects** | 실시간 원자적 카운터 (strong) | 참여 카운터, 동시접속 제한, 슬롯 잔여 |
| **R2** | 대용량 파일 | 이미지, CSV, 아카이브, PDF |
| **Queues** | 비동기 메시지 | 알림 발송, 합성 로그, 환급 배치 |

## API 라우팅 기준

| 유형 | 위치 |
|------|------|
| 프론트 CRUD | Next.js API Routes (`src/app/api/`) |
| 스케줄러/배치/큐/외부 콜백 | Cloudflare Workers (`src/workers/`) |

## 반응형 UI 규칙

모든 테이블·카드·모달·필터 바는 **반응형 필수**. 고정 `grid-cols-N` 금지 → 반드시 반응형 prefix 포함.

```
카드 그리드:   grid-cols-1 sm:grid-cols-2 lg:grid-cols-4
2열 그리드:   grid-cols-1 md:grid-cols-2
테이블:       overflow-x-auto 래퍼 + min-w-[600px]
모달:         w-[calc(100%-2rem)] max-w-{size}
필터 바:      flex-wrap gap-3
페이지 컨테이너: px-4 md:px-6
```

## D1 (SQLite) 제약사항

- `ENUM` → `TEXT CHECK(col IN (...))` / `DATETIME` → `TEXT` (ISO 8601) / `JSON` → `TEXT`
- `BOOLEAN` → `INTEGER` (0/1) / 트랜잭션: D1 batch API 사용
- 10GB 제한 → 분기별 인스턴스 분리 / `RANGE PARTITION` 미지원

## 코딩 패턴 (요약)

- 들여쓰기 4 spaces · TypeScript strict (`any` 금지)
- Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- 브랜치: `feature/*`, `bugfix/*`, `hotfix/*`
- 소프트 삭제: `is_active` / 감사 필드: `created_by`·`updated_by`·`created_at`·`updated_at`

## 디자인 시스템 (Stripe 기반)

- **참조**: [.claude/docs/design.md](.claude/docs/design.md)
- 흰색 베이스 + 딥 네이비 헤딩(`#061b31`) + 퍼플 액센트(`#533afd`)
- Inter 폰트, Weight 300 헤드라인, `tabular-nums`
- 블루 틴티드 그림자, Border radius 4~8px
- 위 값은 기본 프리셋(HQ 테마), 총판별 CSS Variables 오버라이드로 화이트라벨

### UI 폰트 크기 규칙
- 한 영역 내 모든 행은 **동일한 폰트 크기** (셀별 override 금지)
- 강조는 굵기/색상으로, 크기 차별화 X
- **테이블 기본**: 본문 `text-[14px]` / 헤더 `text-[13px]` / 배지·보조버튼 `text-[12px]` / 셀 padding `px-4 py-3`. 상세는 [design.md](.claude/docs/design.md#테이블-폰트-사이즈-규칙-2026-04-16-확정)

## 디렉토리 구조

```
src/
├── app/                    # Next.js App Router
│   ├── (admin)/            # HQ 관리자
│   ├── (distributor)/      # 총판 관리자
│   ├── (client)/           # 클라이언트
│   ├── (landing)/          # 참여자 웹 랜딩 (Phase 2)
│   ├── (media-portal)/     # 매체 포탈 (Phase 2)
│   ├── (reviewer-portal)/  # 리뷰어 포탈 (Phase 3)
│   └── api/                # API Routes
├── lib/
│   ├── services/           # 비즈니스 로직 (도메인별)
│   ├── db/schema/          # Drizzle 스키마 (도메인별)
│   ├── validators/         # Zod 스키마
│   └── utils/              # crypto, date, format 등
├── components/             # 공유 UI 컴포넌트
├── types/                  # TypeScript 타입
└── workers/                # Cloudflare Workers
```

## 시드 데이터 필수

- 기능 구현 완료 후 **반드시 시드 데이터를 삽입**할 것
- 새 테이블/필드 추가 시 기존 시드 데이터도 해당 필드 보완
- 시드 SQL 파일: 프로젝트 루트에 `seed-*.sql` 형태로 생성 → `wrangler d1 execute --local --file=` 로 적용
- 비밀번호는 `password.ts`의 PBKDF2 해시로 생성 (Node.js 스크립트 사용)
- 시드 계정 비밀번호: `test1234`

## 문서 자동 갱신

| 변경 | 갱신 대상 |
|------|-----------|
| 새 API | `api-guidelines.md` + 도메인 `data-structure.md` |
| DB 스키마 | 도메인 `data-structure.md` |
| 비즈니스 로직 | 도메인 `business-flow.md` |
| 아키텍처 | `architecture.md` |

## `.claude/` 레퍼런스

```
.claude/
├── agents/     # backend, fe, dba, reviewer, tester, security, integration, deployment (YAML frontmatter subagent)
├── commands/   # commit-push, verify-app, code-simplifier, check-domain (YAML frontmatter slash command)
├── docs/       # progress, architecture, design, local-development, api-guidelines, coding-standards
│   └── domains/  # 12개 도메인 × 3파일 (README + business-flow + data-structure)
├── rules/      # api-design, code-style, testing
└── settings.local.json
```

도메인 목록: auth, products, orders, distributors, participation, media, notifications, ranking, reviewer, charge, mission-builder, settlement

상세: [Phase 1 진행](.claude/docs/progress.md) | [도메인 관계도](.claude/docs/domains/README.md) | [아키텍처](.claude/docs/architecture.md) | [디자인](.claude/docs/design.md) | [API 가이드](.claude/docs/api-guidelines.md) | [코딩 표준](.claude/docs/coding-standards.md) | [기획문서](리워드플랫폼_기획문서.md)
