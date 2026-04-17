# 로컬 개발 환경 설정

> **최종 업데이트**: 2026-04-17 (멀티 도메인 테스트 섹션 유지)

## 1. 사전 요구사항

- Node.js 20+ (LTS)
- npm 10+
- Git
- Cloudflare 계정 (D1, KV, R2, Workers)
- Wrangler CLI (`npm install -g wrangler`)

## 2. 초기 설정

```bash
# 저장소 클론
git clone <repo-url>
cd self_marketing

# 의존성 설치
npm install

# Wrangler 로그인
wrangler login

# D1 데이터베이스 생성 (최초 1회)
wrangler d1 create self-marketing-db

# 환경 변수 설정
cp .env.example .env.local
# .env.local 에 아래 값 설정:
# - CLOUDFLARE_ACCOUNT_ID
# - D1_DATABASE_ID
# - NCP_API_KEY (이메일 발송)
# - JWT_SECRET
# - ENCRYPTION_KEY (AES-GCM 키)
```

## 3. 개발 서버 실행

```bash
# Next.js 개발 서버
npm run dev
# → http://localhost:3000

# Workers 로컬 개발 (별도 터미널)
npx wrangler dev
# → http://localhost:8787
```

## 4. D1 마이그레이션

```bash
# 마이그레이션 파일 생성
npx wrangler d1 migrations create self-marketing-db "migration_name"

# 로컬 적용
npx wrangler d1 migrations apply self-marketing-db --local

# 프로덕션 적용
npx wrangler d1 migrations apply self-marketing-db --remote
```

## 5. 주요 명령어

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | Next.js 개발 서버 |
| `npm run build` | 프로덕션 빌드 |
| `npm run lint` | ESLint 검사 |
| `npx tsc --noEmit` | TypeScript 타입 체크 |
| `npx wrangler dev` | Workers 로컬 개발 |
| `npx wrangler deploy` | Workers 프로덕션 배포 |
| `npx wrangler d1 execute self-marketing-db --local --command="SQL"` | D1 로컬 쿼리 |

## 6. 디렉토리별 역할

```
src/app/        → 페이지 및 API 라우트 (변경 시 브라우저에서 확인)
src/lib/        → 비즈니스 로직 (서비스, DB, 유틸)
src/components/ → UI 컴포넌트
src/types/      → TypeScript 타입
src/workers/    → Cloudflare Workers (wrangler로 별도 실행)
migrations/     → D1 마이그레이션 SQL
```

## 7. 환경 변수

| 변수 | 설명 | 필수 |
|------|------|------|
| `CLOUDFLARE_ACCOUNT_ID` | CF 계정 ID | Y |
| `D1_DATABASE_ID` | D1 DB ID | Y |
| `JWT_SECRET` | JWT 서명 키 | Y |
| `ENCRYPTION_KEY` | AES-GCM 암호화 키 (32bytes hex) | Y |
| `NCP_API_KEY` | NCP 이메일 API 키 | Y |
| `NCP_SECRET_KEY` | NCP 시크릿 키 | Y |
| `ROCKY_SERVER_URL` | 이미지 인증 서버 URL | Phase 3 |

## 8. 멀티 도메인 로컬 테스트 (현행 — 2026-04-16)

`middleware.ts` 가 Host 헤더로 영역을 분기한다. 로컬에서는 아래 hosts 엔트리가 필요:

```
# Windows: C:\Windows\System32\drivers\etc\hosts
# macOS/Linux: /etc/hosts
127.0.0.1 client.local
127.0.0.1 media.local
```

| 도메인 | 용도 | 진입 동작 |
|--------|------|-----------|
| `localhost` / `127.0.0.1` | HQ 통합 어드민 | `/` → `/dashboard` |
| `client.local` | 클라이언트(광고주) 포탈 — 스타마케팅 총판에 연결 | `/` → `/login` → `/client/*` rewrite |
| `media.local` | 매체 포탈 | `/` → `/media-portal` |
| 그 외 host | `distributors.domain` 으로 총판 매칭 | 매칭 실패 시 "총판을 찾을 수 없습니다" |

**`next.config.ts` allowedDevOrigins 설정**:
```ts
allowedDevOrigins: ["busan.local", "client.local", "media.local"]
```
Next.js 16 이 dev 리소스(/_next/webpack-hmr)에 대해 cross-origin 을 차단하므로 hosts 에 매핑한 도메인은 이 배열에 등록 필수. 누락 시 "로딩 중..." 무한 상태가 됨.

**middleware 상수** (`src/middleware.ts`):
- `HQ_HOSTS = ["localhost", "127.0.0.1"]`
- `MEDIA_HOSTS = ["media.local"]`
- 나머지는 `distributors.domain` 룩업

## 9. 문제 해결

### D1 로컬 DB 초기화
```bash
rm -rf .wrangler/state
npx wrangler d1 migrations apply self-marketing-db --local
```

### 포트 충돌
```bash
# 3000 포트 사용 중일 때
npm run dev -- -p 3001
```
