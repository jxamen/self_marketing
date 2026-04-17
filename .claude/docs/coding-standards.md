# 코딩 표준

> **최종 업데이트**: 2026-04-17
>
> 이 문서는 파일 네이밍·아키텍처 재활용·프로젝트 고유 패턴만 다룬다. DB/Workers/원장/보안 등 **핵심 룰은 CLAUDE.md와 [.claude/rules/](../rules/)** 에서 관리.

## 1. 일반 규칙

| 항목 | 표준 |
|------|------|
| 들여쓰기 | 4 spaces |
| 언어 | TypeScript (strict mode) |
| 인프라 | Cloudflare (Workers, Pages, D1, KV, R2, Queues, DO) |
| DB | D1 (SQLite 호환) + **Drizzle ORM** |
| 커밋 | Conventional Commits |

## 2. 파일 네이밍

### API (Route Handlers)
| 유형 | 패턴 | 예시 |
|------|------|------|
| Route | `route.ts` | `src/app/api/v1/hq/products/route.ts` |
| Dynamic | `[id]/route.ts` | `src/app/api/v1/hq/products/[id]/route.ts` |
| Action | `{action}/route.ts` | `src/app/api/v1/hq/products/[id]/publish/route.ts` |

### 서비스
| 유형 | 패턴 | 예시 |
|------|------|------|
| Service | `{domain}.service.ts` | `src/lib/services/order/order.service.ts` |
| Validator | `{domain}.validator.ts` | `src/lib/validators/order.validator.ts` |
| Type | `{domain}.types.ts` | `src/types/order.types.ts` |

### 프론트엔드
| 유형 | 패턴 | 예시 |
|------|------|------|
| Page | `page.tsx` | `src/app/(admin)/orders/page.tsx` |
| Layout | `layout.tsx` | `src/app/(admin)/layout.tsx` |
| Component | `PascalCase.tsx` | `src/components/ui/Button.tsx` |
| Hook | `use{Name}.ts` | `src/lib/hooks/useAuth.ts` |

## 2-A. 총판·클라이언트 페이지는 HQ 어드민을 재활용 (2026-04-16)

HQ 통합 관리자(`src/app/(admin)/*`)가 기획서 기준으로 먼저 구현되어 있음. 총판(`/distributor/*`) / 클라이언트(`/client/*`) 페이지는 HQ 버전을 **기반으로 가져다 쓰고** 역할 범위에 맞는 추가 작업만 한다.

**Why**: 공통 UI (LNB / Header / Table / Footer / 모달 / 필터 바 / 페이지네이션) 가 HQ 버전에 정돈되어 있음. 처음부터 새로 짜면 중복 · 스타일 불일치 생김.

**How to apply**:
- 총판/클라이언트 페이지 작업 요청 시 **먼저 `src/app/(admin)/` 아래 대응 페이지 확인**. 있으면 복사/참조로 시작.
- 쉘 (`DistributorShell`, `ClientShell`) · Header · Table · 모달은 HQ 버전의 구조/클래스/간격 그대로 유지. 새로 디자인 금지.
- 공용 컴포넌트 (`src/components/common/*`, `OrderDetailModal`, `ChargeDetailModal`) 는 `apiPrefix` / `readOnly` / `scope` 같은 prop 으로 역할 분기 — **새 컴포넌트 만들기보다 기존에 prop 추가** 우선.
- 차이점: 스코프 강제 (`WHERE distributor_id`) · 민감 필드 제거 · 일부 액션 제한 (3-Check 는 HQ 전용 등). 레이아웃·표 컬럼·필터 바 순서는 HQ 와 동일.
- HQ 에 해당 페이지가 아직 없으면 먼저 HQ 부터 구현.

## 3. 아키텍처 패턴 (재활용 전략)

Thin Route / Thick Service 기본 패턴과 Drizzle 전용·Service Bindings·Append-Only 원장 규칙은 [CLAUDE.md 핵심 규칙](../../CLAUDE.md) 및 [rules/code-style.md](../rules/code-style.md) · [rules/api-design.md](../rules/api-design.md) 참조.

### SQLite 호환 (Drizzle 스키마 작성 시 주의)
- `ENUM` → `text()` + `.check()` / `DATETIME` → `text()` (ISO8601) / `JSON` → `text()` (JSON 문자열)
- `BOOLEAN` → `integer({ mode: 'boolean' })` / `DECIMAL` → `real()`
- 트랜잭션: D1 batch API 사용 (`BEGIN`/`COMMIT` 직접 사용 불가)

## 5. Zod 검증

```typescript
// src/lib/validators/order.validator.ts
import { z } from 'zod';

export const orderCreateSchema = z.object({
    product_id: z.number().int().positive(),
    quantity: z.number().int().min(1).max(100000),
    distributor_id: z.number().int().positive(),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
```

## 6. 에러 핸들링

```typescript
// 표준 에러 응답
export function errorResponse(code: string, message: string, status: number) {
    return Response.json(
        { error: { code, message } },
        { status, headers: { 'X-Request-Id': crypto.randomUUID() } }
    );
}

// 사용
return errorResponse('LIMIT_EXCEEDED', '일일 참여 한도를 초과했습니다', 429);
return errorResponse('INSUFFICIENT_CREDIT', '크레딧이 부족합니다', 402);
```

## 7. TypeScript 규칙

- `strict: true` (tsconfig)
- `any` 사용 금지 (불가피한 경우 `unknown` + 타입 가드)
- 인터페이스보다 `type` 선호 (union/intersection 용이)
- 함수 반환 타입 명시 (public API)

## 8. React 컴포넌트 규칙

```typescript
// Server Component (기본)
export default async function OrdersPage() {
    const orders = await orderService.list();
    return <OrderTable orders={orders} />;
}

// Client Component (상호작용 필요 시만)
'use client';
export function OrderFilter({ onFilter }: { onFilter: (f: Filter) => void }) {
    // ...
}
```

- Server Component 기본, `'use client'`는 필요한 곳만
- Props는 인라인 타입 또는 `type` 사용
- `key` prop 누락 주의

## 9. 보안 코딩 (요약)

스코프 강제·민감 데이터 비노출·AES-256-GCM 암호화·감사 로그·색상 하드코딩 금지 상세는 [rules/api-design.md](../rules/api-design.md) 및 [CLAUDE.md 핵심 규칙 요약](../../CLAUDE.md) 참조. 이 문서는 코딩 표준 관점의 네이밍/패턴에 집중한다.
