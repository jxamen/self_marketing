# Charge 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 충전 요청 플로우

```
클라이언트/총판(DS)              시스템                    Finance-Ops
──────────────────              ──────                    ───────────
1. 충전 요청 생성
   (supply_amount 입력)
        │
        ▼
   VAT 자동 계산 ──────→ 2. 충전 요청 저장
   vat = supply × 0.1       status: pending
   total = supply × 1.1     payment_confirmed: false
                             invoice_issued: false
                             approved: false
                                  │
                                  ▼
                        입금 안내 (계좌, 금액) 발송
```

### VAT 계산 예시

```
공급가액 (supply_amount):   1,000,000원
부가세 (vat_amount, 10%):     100,000원
────────────────────────────────────────
총 결제 금액 (total_amount): 1,100,000원
```

## 2. 3-Check 독립 처리 플로우

```
                    ┌────────────────────────────────────┐
                    │      charge_request (pending)       │
                    │  payment_confirmed: false            │
                    │  invoice_issued: false               │
                    │  approved: false                     │
                    └──────────┬─────────────────────────┘
                               │
            ┌──────────────────┼──────────────────┐
            ▼                  ▼                  ▼
   ┌─────────────────┐ ┌─────────────────┐ ┌─────────────┐
   │ 입금 확인        │ │ 계산서 발행      │ │ 최종 승인    │
   │ payment_confirm  │ │ invoice_issue   │ │ approve     │
   │ ───────────────  │ │ ───────────────  │ │ ──────────  │
   │ 어떤 순서로든    │ │ 어떤 순서로든    │ │ 어떤 순서로든│
   │ 독립 수행 가능   │ │ 독립 수행 가능   │ │ 독립 수행   │
   └────────┬────────┘ └────────┬────────┘ └──────┬──────┘
            │                   │                  │
            ▼                   ▼                  ▼
   payment_confirmed:    invoice_issued:      approved: true
   true                  true                     │
                                                  ▼
                                          ★ 잔액 반영 트리거 ★
                                          credit_ledger INSERT
                                          balance 갱신
```

> **핵심**: 3개 체크는 순서 무관. 예를 들어 승인(approve)을 먼저 하고, 나중에 입금 확인과 계산서 발행을 할 수 있다. 단, `approved` 시점에만 잔액이 반영된다.

### 가능한 처리 순서 예시

```
Case A: 입금 확인 → 계산서 발행 → 승인 (일반적)
Case B: 승인 → 입금 확인 → 계산서 발행 (긴급)
Case C: 계산서 발행 → 승인 → 입금 확인 (후입금)
Case D: 승인만 (입금/계산서 미완) — 잔액 반영됨
```

## 3. 승인 → 잔액 반영 플로우

```
Finance-Ops: approve
        │
        ▼
  ┌─────────────────────┐
  │ 트랜잭션 시작         │
  │                     │
  │ 1. charge_request   │
  │    approved = true  │
  │    approved_by = X  │
  │    approved_at = now│
  │                     │
  │ 2. client_credit_   │
  │    ledger INSERT    │
  │    type: CHARGE     │
  │    amount: +supply  │
  │                     │
  │ 3. client_balances  │
  │    available += N   │
  │                     │
  │ 트랜잭션 커밋         │
  └─────────────────────┘
        │
        ▼
  알림 발송: CHARGE_APPROVED
  (클라이언트/총판에게)
```

## 4. 주문 시 잔액 차감 플로우

```
클라이언트              시스템
──────────              ──────
1. 주문 생성 요청
   (amount: N)
        │
        ▼
   잔액 검증
   available ≥ N ?
        │
   ┌────┴────┐
   ▼         ▼
  충분      부족
   │         │
   ▼         ▼
 차감 실행   402 INSUFFICIENT_CREDIT
   │         (충전 안내 포함)
   ▼
 credit_ledger INSERT
   type: ORDER_DEBIT
   amount: -N
   │
   ▼
 balance 갱신
 available -= N
   │
   ▼
 주문 생성 완료
```

## 5. 주문 취소 → 환불 플로우

```
주문 취소 이벤트
      │
      ▼
 credit_ledger INSERT
   type: REFUND
   amount: +N (원래 차감액)
   reference: order_id
      │
      ▼
 balance 갱신
 available += N
      │
      ▼
 알림 발송: CHARGE_REFUNDED
```

## 6. 장기 미처리 에스컬레이션

```
                    charge_request 생성
                           │
                           ▼
                    ┌──────────────┐
                    │   pending    │
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         3일 경과      5일 경과      7일 경과
              │            │            │
              ▼            ▼            ▼
         1차 알림      2차 알림      자동 만료 옵션
         (담당자)      (매니저)      (cancel 가능)
```

### 에스컬레이션 규칙

| 경과일 | 조건 | 액션 |
|--------|------|------|
| 3일 | 입금 미확인 (`payment_confirmed = false`) | Finance-Ops 담당자 알림 |
| 5일 | 여전히 미처리 | Finance-Ops 매니저 알림 |
| 7일 | 입금 미확인 상태 지속 | 자동 만료 옵션 활성화 (수동 cancel 가능) |

## 7. 상태 머신

### charge_request 상태

```
┌─────────┐
│ pending │
└────┬────┘
     │
     │  (3-check 진행 중)
     ▼
┌──────────────┐
│  processing  │  ← 1개 이상 check 완료
└──────┬───────┘
  ┌────┴────┐
  ▼         ▼
┌────────┐ ┌──────────┐
│approved│ │ canceled │
│(완료)   │ │(취소)     │
└────────┘ └──────────┘
     │
     ▼
┌──────────┐
│ refunded │  ← 전액 환불 시
└──────────┘
```

> **Note**: `approved` 전환은 `approved` check 완료 시점. `processing`은 `payment_confirmed` 또는 `invoice_issued` 중 하나라도 완료된 상태.

## Credit Ledger 트랜잭션 타입

| Type | 방향 | 설명 | Reference |
|------|------|------|-----------|
| `CHARGE` | + | 충전 승인 | charge_request |
| `ORDER_DEBIT` | - | 주문 차감 | order |
| `REFUND` | + | 주문 취소 환불 | order |
| `ADJUSTMENT` | +/- | HQ 수동 조정 | - |
