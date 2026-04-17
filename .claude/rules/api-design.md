# API 설계 규칙

> **최종 업데이트**: 2026-04-17

## 필수 규칙

### 1. 스코프 강제 (Mandatory Scope Enforcement)
모든 비-HQ API는 요청 컨텍스트에서 스코프 ID를 추출하여 **모든 쿼리에 WHERE 조건으로 강제**한다.

```typescript
// ✅ Drizzle ORM — 스코프 포함
const result = await db.select().from(orders)
    .where(and(eq(orders.distributorId, ctx.distributorId), eq(orders.status, status)));

// ❌ 스코프 누락 (금지)
const result = await db.select().from(orders).where(eq(orders.status, status));
```

### 2. 민감 데이터 비노출 (Sensitive Field Stripping)
외부 응답에서 다음 필드를 **반드시 제거**:
- `is_synth`, `synth_seed` — 합성 여부
- `fulfillment_ratio`, `real_quota`, `synth_quota` — 실참여율
- `participations_real`, `participations_synth` — 실/합성 분리 수치
- 리뷰어 PII (`real_name_enc`, `bank_account_enc`, `resident_id_hash`)

```typescript
// 응답 전 필드 제거
function stripInternalFields(row: any) {
    const { is_synth, synth_seed, fulfillment_ratio, real_quota, synth_quota, ...safe } = row;
    return safe;
}
```

### 3. 표준 응답 포맷
```typescript
// 성공
{ "data": {...}, "request_id": "uuid" }

// 목록
{ "data": [...], "pagination": { "total": 0, "page": 1, "per_page": 20 }, "request_id": "uuid" }

// 에러
{ "error": { "code": "ERROR_CODE", "message": "설명" }, "request_id": "uuid" }
```

### 4. Drizzle ORM 전용
모든 DB 접근은 **Drizzle ORM** 사용. 로우 SQL 직접 작성 금지 (Drizzle `sql` 템플릿 리터럴은 허용).

### 5. Append-Only 원장
`*_ledger`, `*_logs` 접미사 테이블에 **UPDATE/DELETE 절대 금지**. 조정은 새 행 INSERT.

### 6. 입력 검증
모든 API 입력은 **Zod 스키마**로 검증 후 처리.

### 7. 감사 로그
다음 액션은 반드시 감사 로그 기록:
- fulfillment_ratio 변경
- 리뷰어 민감정보 복호화 조회
- 포인트 수동 조정
- 블랙리스트 등재/해제
- 충전 승인
- 환급 승인

## 권장 규칙

### 8. Rate Limit
역할별 분당 제한 설정. Redis 토큰 버킷 (KV 또는 Durable Objects).

### 9. 서명 다운로드
파일 다운로드는 서명 URL (1회성, 5분 TTL).

### 10. 멱등성
POST 액션(승인, 체크 등)은 중복 호출 시 동일 결과 반환.
