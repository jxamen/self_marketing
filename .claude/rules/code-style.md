# 코드 스타일 규칙

> **최종 업데이트**: 2026-04-17

## 필수 규칙

### 1. Thin Route / Thick Service
API Route Handler에 비즈니스 로직을 넣지 않는다. 서비스 레이어에 위임.

```typescript
// ✅ Route Handler (최대 10줄)
export async function POST(req: Request) {
    const body = await req.json();
    const input = createOrderSchema.parse(body);
    const result = await orderService.create(input, ctx);
    return Response.json({ data: result }, { status: 201 });
}

// ✅ Service Layer (비즈니스 로직)
class OrderService {
    async create(input: OrderCreateInput, ctx: RequestContext) {
        // 잔액 확인, fulfillment 산출, 합성 로그 생성, 스케줄 등록 등
    }
}
```

### 2. 들여쓰기
4 spaces. Tab 사용 금지.

### 3. TypeScript Strict
- `strict: true` (tsconfig)
- `any` 사용 금지 → `unknown` + 타입 가드
- 공개 함수 반환 타입 명시

### 4. 네이밍 컨벤션

| 대상 | 규칙 | 예시 |
|------|------|------|
| 파일 (컴포넌트) | PascalCase | `OrderTable.tsx` |
| 파일 (서비스) | kebab-case | `order.service.ts` |
| 파일 (유틸) | kebab-case | `crypto.ts` |
| 변수/함수 | camelCase | `createOrder()` |
| 상수 | UPPER_SNAKE | `MAX_RETRY_COUNT` |
| 타입/인터페이스 | PascalCase | `OrderCreateInput` |
| DB 컬럼 | snake_case | `created_at` |
| API 경로 | kebab-case | `/v1/hq/charge-requests` |
| 이벤트 코드 | UPPER_SNAKE | `ORDER_RECEIVED` |

### 5. 함수 크기
- 50줄 이하 권장
- 초과 시 의미 단위로 분리

### 5-A. 파일 크기 — 분리 기준 (2026-04-17 확정)

`500줄` 은 **경고 선**일 뿐 "반드시 분리" 기준이 아니다. 파일 분리는 코드 총량·import 중복·조합 파사드 오버헤드를 오히려 늘릴 수 있다.

| 줄 수 | 조치 |
|-------|------|
| **~500줄** | 분리 제외 (수용 범위) |
| **500~700줄** | 원본이 섹션 주석으로 잘 정리돼 있고 "하나의 개념"이면 유지. 다중 개념 혼재 시만 분리 |
| **700~1000줄** | 분리 대상 (신중히) |
| **1000줄+** | 분리 필수 |
| **2000줄+** | 최우선 분리 |

**Why**: 525줄짜리 `credit.service.ts` 를 5개 파일로 분리했을 때 총 라인 수가 오히려 +22% 증가(525→640), errors.ts 9줄짜리 과분리 발생. 작은 파일 분리는 독립적 개념이 여럿 섞여 있을 때만 순익이 난다.

**How to apply**:
- 분리 전 먼저 파일 내 "독립적 개념이 3개 이상 있는지" 확인 (한 도메인 내 여러 서브도메인)
- 분리 후 조합 파사드가 30줄 넘으면 과분리 신호
- `*_ledger`/`*_logs` 처럼 단일 도메인 관심사는 700줄 넘기 전까지 한 파일 유지

### 6. 파라미터 수
- 4개 이하 권장
- 초과 시 객체로 묶기

### 7. import 순서
1. Node.js/외부 라이브러리
2. `@/lib/*` (서비스, 유틸)
3. `@/components/*` (UI)
4. `@/types/*` (타입)
5. 상대 경로 (같은 디렉토리)

### 8. DB — Drizzle ORM 전용
- 모든 DB 접근은 Drizzle ORM 사용. 로우 SQL 금지 (Drizzle `sql` 템플릿 리터럴은 허용)
- 스키마: `src/lib/db/schema/` 도메인별 파일
- 마이그레이션: `drizzle-kit generate` → `wrangler d1 migrations apply`

### 9. Workers 통신 — Service Bindings
- Next.js ↔ Workers: Service Bindings 사용 (HTTP fetch 금지)
- Workers 간 통신도 동일

### 10. 색상 하드코딩 금지
- 컴포넌트에 색상값 직접 사용 금지 (`bg-[#533afd]`, `bg-purple-600` 등)
- CSS Variables → Tailwind 매핑만 사용 (`bg-primary`, `text-heading` 등)
- 허용: `white`, `black`, `transparent`, `currentColor`

## 권장 규칙

### 11. Server vs Client Components
- 기본: Server Component
- `'use client'`는 사용자 상호작용이 필요한 곳만

### 12. 에러 핸들링
- Service에서 throw → Route에서 catch
- 사용자 정의 에러 클래스 사용

### 13. 주석
- 코드로 의도가 명확한 경우 주석 불필요
- 비즈니스 규칙이나 "왜" 에 대한 주석만 작성
- JSDoc은 공개 API에만

### 14. 테스트 파일 위치
- `__tests__/` 디렉토리 또는 `.test.ts` 접미사
- 서비스와 같은 디렉토리에 위치
