# Charge 데이터 구조

> **최종 업데이트**: 2026-04-12

## DB 스키마

### charge_requests

충전 요청 (3-check 상태 포함).

```sql
CREATE TABLE charge_requests (
  id                    TEXT PRIMARY KEY,     -- ULID
  client_id             TEXT NOT NULL,        -- distributor or client ID
  client_type           TEXT NOT NULL,        -- distributor | client
  supply_amount         INTEGER NOT NULL,     -- 공급가액 (VAT 제외)
  vat_amount            INTEGER NOT NULL,     -- 부가세 (supply × 10%)
  total_amount          INTEGER NOT NULL,     -- 총 결제 금액 (supply + vat)
  status                TEXT NOT NULL DEFAULT 'pending',
  -- pending | processing | approved | canceled | refunded

  -- 3 independent checks (any order)
  payment_confirmed     INTEGER NOT NULL DEFAULT 0,
  payment_confirmed_by  TEXT,
  payment_confirmed_at  TEXT,

  invoice_issued        INTEGER NOT NULL DEFAULT 0,
  invoice_issued_by     TEXT,
  invoice_issued_at     TEXT,
  invoice_id            TEXT,               -- FK to tax_invoices

  approved              INTEGER NOT NULL DEFAULT 0,
  approved_by           TEXT,
  approved_at           TEXT,

  memo                  TEXT,
  canceled_at           TEXT,
  canceled_by           TEXT,
  cancel_reason         TEXT,
  created_by            TEXT NOT NULL,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### charge_request_logs

충전 요청 상태 변경 이력.

```sql
CREATE TABLE charge_request_logs (
  id                TEXT PRIMARY KEY,
  charge_request_id TEXT NOT NULL REFERENCES charge_requests(id),
  action            TEXT NOT NULL,
  -- created | payment_confirmed | invoice_issued | approved | canceled | refunded
  performed_by      TEXT NOT NULL,
  detail            TEXT,                 -- JSON: additional details
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### client_credit_ledger

크레딧 원장 (append-only).

```sql
CREATE TABLE client_credit_ledger (
  id              TEXT PRIMARY KEY,
  client_id       TEXT NOT NULL,
  client_type     TEXT NOT NULL,         -- distributor | client
  type            TEXT NOT NULL,
  -- CHARGE | ORDER_DEBIT | REFUND | ADJUSTMENT
  amount          INTEGER NOT NULL,       -- positive: credit, negative: debit
  balance_after   INTEGER NOT NULL,       -- running balance snapshot
  reference_type  TEXT,                   -- charge_request | order
  reference_id    TEXT,
  description     TEXT,
  created_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
-- NOTE: UPDATE/DELETE forbidden (append-only)
```

### client_balances

잔액 캐시.

```sql
CREATE TABLE client_balances (
  client_id       TEXT NOT NULL,
  client_type     TEXT NOT NULL,
  available       INTEGER NOT NULL DEFAULT 0,
  total_charged   INTEGER NOT NULL DEFAULT 0,
  total_used      INTEGER NOT NULL DEFAULT 0,
  total_refunded  INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (client_id, client_type)
);
```

### tax_invoices

세금계산서.

```sql
CREATE TABLE tax_invoices (
  id                TEXT PRIMARY KEY,
  charge_request_id TEXT REFERENCES charge_requests(id),
  client_id         TEXT NOT NULL,
  client_type       TEXT NOT NULL,
  invoice_number    TEXT NOT NULL UNIQUE,   -- 세금계산서 번호
  supply_amount     INTEGER NOT NULL,
  vat_amount        INTEGER NOT NULL,
  total_amount      INTEGER NOT NULL,
  issue_date        TEXT NOT NULL,
  issuer_info       TEXT NOT NULL,          -- JSON: {company, business_number, representative, address}
  receiver_info     TEXT NOT NULL,          -- JSON: {company, business_number, representative, address}
  status            TEXT NOT NULL DEFAULT 'issued',
  -- issued | canceled | modified
  pdf_key           TEXT,                   -- R2 key for PDF
  nts_confirmation  TEXT,                   -- 국세청 승인번호
  created_by        TEXT NOT NULL,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
```

## API 엔드포인트

### HQ Charge Management API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/charges` | 충전 요청 목록 (필터/검색) |
| GET | `/api/hq/charges/:id` | 충전 요청 상세 |
| PUT | `/api/hq/charges/:id/payment-confirm` | 입금 확인 |
| PUT | `/api/hq/charges/:id/invoice-issue` | 계산서 발행 연결 |
| PUT | `/api/hq/charges/:id/approve` | 최종 승인 |
| PUT | `/api/hq/charges/:id/cancel` | 충전 취소 |
| GET | `/api/hq/charges/pending` | 미처리 건 목록 |
| GET | `/api/hq/charges/escalated` | 에스컬레이션 대상 |
| GET | `/api/hq/client-balances` | 전체 클라이언트 잔액 |
| GET | `/api/hq/client-balances/:clientId` | 특정 클라이언트 잔액 |
| GET | `/api/hq/credit-ledger/:clientId` | 클라이언트 원장 조회 |
| POST | `/api/hq/credit-ledger/adjust` | 수동 잔액 조정 |
| GET | `/api/hq/tax-invoices` | 세금계산서 목록 |
| POST | `/api/hq/tax-invoices` | 세금계산서 생성 |
| GET | `/api/hq/tax-invoices/:id` | 세금계산서 상세 |
| PUT | `/api/hq/tax-invoices/:id/cancel` | 세금계산서 취소 |

### Client/DS Charge API

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/client/charges` | 충전 요청 생성 |
| GET | `/api/client/charges` | 내 충전 요청 목록 |
| GET | `/api/client/charges/:id` | 충전 요청 상세 |
| GET | `/api/client/balance` | 내 잔액 조회 |
| GET | `/api/client/credit-ledger` | 내 크레딧 내역 |
| GET | `/api/client/tax-invoices` | 내 세금계산서 목록 |

## Notification 이벤트

| Event | 수신자 | 설명 |
|-------|--------|------|
| `CHARGE_REQUESTED` | Finance-Ops | 새 충전 요청 |
| `CHARGE_PAYMENT_CONFIRMED` | Client/DS | 입금 확인됨 |
| `CHARGE_INVOICE_ISSUED` | Client/DS | 계산서 발행됨 |
| `CHARGE_APPROVED` | Client/DS | 충전 승인 (잔액 반영) |
| `CHARGE_CANCELED` | Client/DS | 충전 취소 |
| `CHARGE_REFUNDED` | Client/DS | 환불 완료 |
| `CHARGE_ESCALATED` | Finance-Ops Manager | 장기 미처리 에스컬레이션 |
| `BALANCE_LOW` | Client/DS | 잔액 부족 경고 |

## 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| `VAT_RATE` | 부가세율: 10% |
| `THREE_CHECK_INDEPENDENT` | 3개 체크는 순서 무관, 독립 수행 |
| `APPROVE_TRIGGERS_CREDIT` | `approved` 완료 시점에만 잔액 반영 |
| `LEDGER_IMMUTABLE` | credit_ledger는 UPDATE/DELETE 불가 |
| `ESCALATION_DAY_3` | 3일 미처리 시 담당자 알림 |
| `ESCALATION_DAY_5` | 5일 미처리 시 매니저 알림 |
| `AUTO_EXPIRE_DAY_7` | 7일 입금 미확인 시 자동 만료 옵션 |
| `INSUFFICIENT_CREDIT_CODE` | 잔액 부족 시 HTTP 402 반환 |

## RBAC 권한

| Permission | 설명 | 기본 역할 |
|------------|------|-----------|
| `charge.payment_confirm` | 입금 확인 처리 | Finance-Ops |
| `charge.invoice_issue` | 세금계산서 발행/연결 | Finance-Ops |
| `charge.approve` | 충전 최종 승인 | Finance-Ops, Finance-Manager |
| `charge.cancel` | 충전 취소 | Finance-Manager |
| `charge.adjust` | 수동 잔액 조정 | Finance-Manager |
