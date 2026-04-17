# 테스트 규칙

> **최종 업데이트**: 2026-04-17

## 필수 규칙

### 1. 기능 변경 시 테스트 필수
새 기능 추가 또는 기존 기능 수정 시 반드시 테스트 작성.

### 2. 테스트 도구
- 단위 테스트: **Vitest**
- E2E 테스트: **Playwright** (Phase 2+)
- D1 테스트: Miniflare 또는 인메모리 SQLite

### 3. AAA 패턴
```typescript
test('주문 생성 시 잔액이 부족하면 INSUFFICIENT_CREDIT 에러', async () => {
    // Arrange
    const client = await createTestClient({ balance: 100 });
    const product = await createTestProduct({ min_price: 500 });

    // Act
    const result = orderService.create({
        client_id: client.id,
        product_id: product.id,
        quantity: 1,
    });

    // Assert
    await expect(result).rejects.toThrow('INSUFFICIENT_CREDIT');
});
```

### 4. 테스트 격리
- 테스트 간 상태 공유 금지
- 각 테스트는 독립적으로 실행 가능
- DB는 테스트마다 초기화 (인메모리 D1)

### 5. 핵심 비즈니스 로직 테스트 필수

| 영역 | 테스트 시나리오 |
|------|----------------|
| 인증 | 회원가입 → 이메일 인증 → 로그인, 미인증 로그인 차단 |
| 충전 | 3단계 독립 체크, 승인 시 포인트 지급, 잔액 부족 주문 거부 |
| 주문 | fulfillment ratio 산출, 합성 로그 결정성, 시간대 분배 |
| 참여 | 제한 정책 초과 차단, 봇 감지 점수 계산, 로직 체인 검증 |
| 리뷰어 | 배정 → 제출 → 검수 → 포인트, 환급 → 세금 계산 |
| 스코프 | 총판 A 데이터에 총판 B가 접근 불가 |
| 민감 데이터 | 외부 응답에 is_synth 미포함, 리뷰어 PII 마스킹 |

### 6. 테스트 네이밍
```typescript
// 한국어 or 영어 모두 허용
test('주문 생성 시 합성 로그가 즉시 생성된다', ...);
test('should generate synthetic logs immediately on order creation', ...);
```

## 권장 규칙

### 7. 팩토리 패턴
테스트 데이터 생성에 팩토리 함수 사용:
```typescript
// src/lib/test-utils/factories.ts
export async function createTestOrder(overrides?: Partial<Order>) {
    return {
        order_id: nextId(),
        quantity: 100,
        status: 'pending',
        fulfillment_ratio: 0.5,
        ...overrides,
    };
}
```

### 8. 스냅샷 테스트 제한
UI 컴포넌트 스냅샷 테스트는 최소한으로. 비즈니스 로직 테스트 우선.

### 9. CI 통합
- PR 시 자동 테스트 실행
- 커버리지 리포트 생성
- 테스트 실패 시 머지 차단
