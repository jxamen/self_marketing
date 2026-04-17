# Settlement 데이터 구조

> **최종 업데이트**: 2026-04-12

## DB 스키마

### settlements

총판 정산 내역.

```sql
CREATE TABLE settlements (
  id                      TEXT PRIMARY KEY,     -- ULID
  distributor_id          TEXT NOT NULL,         -- FK to distributors
  period_year             INTEGER NOT NULL,
  period_month            INTEGER NOT NULL,
  period_start            TEXT NOT NULL,         -- 정산 시작일 (YYYY-MM-DD)
  period_end              TEXT NOT NULL,         -- 정산 종료일 (YYYY-MM-DD)

  -- amounts
  total_client_payment    INTEGER NOT NULL DEFAULT 0,  -- 클라이언트 결제액 합계
  total_hq_cost           INTEGER NOT NULL DEFAULT 0,  -- HQ 비용 합계
  total_pg_fee            INTEGER NOT NULL DEFAULT 0,  -- PG 수수료 합계
  distributor_revenue     INTEGER NOT NULL DEFAULT 0,  -- 총판 수익 (payment - cost - fee)

  -- counts
  order_count             INTEGER NOT NULL DEFAULT 0,
  participation_count     INTEGER NOT NULL DEFAULT 0,

  -- reconciliation
  reconciliation_status   TEXT NOT NULL DEFAULT 'pending',
  -- pending | matched | warning | error
  reconciliation_detail   TEXT,                  -- JSON: mismatch details

  -- status
  status                  TEXT NOT NULL DEFAULT 'draft',
  -- draft | reviewed | approved | rejected | paid

  reviewed_by             TEXT,
  reviewed_at             TEXT,
  approved_by             TEXT,
  approved_at             TEXT,
  paid_at                 TEXT,
  rejection_reason        TEXT,
  memo                    TEXT,

  created_by              TEXT NOT NULL,
  created_at              TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at              TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(distributor_id, period_year, period_month)
);
```

### media_settlements

매체 정산 내역.

```sql
CREATE TABLE media_settlements (
  id                      TEXT PRIMARY KEY,     -- ULID
  media_source_id         TEXT NOT NULL,         -- FK to media_sources
  period_year             INTEGER NOT NULL,
  period_month            INTEGER NOT NULL,
  period_start            TEXT NOT NULL,
  period_end              TEXT NOT NULL,

  -- amounts
  participation_count     INTEGER NOT NULL DEFAULT 0,  -- 유효 참여 건수
  unit_price              INTEGER NOT NULL DEFAULT 0,  -- 건당 단가
  total_payable           INTEGER NOT NULL DEFAULT 0,  -- 지급액 (count × price)

  -- reconciliation
  reconciliation_status   TEXT NOT NULL DEFAULT 'pending',
  -- pending | matched | warning | error
  reconciliation_detail   TEXT,                  -- JSON: mismatch details

  -- status
  status                  TEXT NOT NULL DEFAULT 'draft',
  -- draft | reviewed | approved | rejected | paid

  reviewed_by             TEXT,
  reviewed_at             TEXT,
  approved_by             TEXT,
  approved_at             TEXT,
  paid_at                 TEXT,
  rejection_reason        TEXT,
  memo                    TEXT,

  created_by              TEXT NOT NULL,
  created_at              TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at              TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(media_source_id, period_year, period_month)
);
```

## API 엔드포인트

### HQ Settlement API

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/hq/settlements/run` | 정산 실행 (기간 지정) |
| GET | `/api/hq/settlements` | 정산 목록 (필터: 기간, 총판, 상태) |
| GET | `/api/hq/settlements/:id` | 정산 상세 (주문 내역 포함) |
| PUT | `/api/hq/settlements/:id/review` | 정산 검토 완료 |
| PUT | `/api/hq/settlements/:id/approve` | 정산 승인 |
| PUT | `/api/hq/settlements/:id/reject` | 정산 거절 |
| PUT | `/api/hq/settlements/:id/pay` | 지급 완료 처리 |
| GET | `/api/hq/settlements/:id/reconciliation` | 대사 결과 상세 |
| POST | `/api/hq/settlements/:id/recalculate` | 정산 재계산 |
| GET | `/api/hq/media-settlements` | 매체 정산 목록 |
| GET | `/api/hq/media-settlements/:id` | 매체 정산 상세 |
| PUT | `/api/hq/media-settlements/:id/approve` | 매체 정산 승인 |
| PUT | `/api/hq/media-settlements/:id/pay` | 매체 지급 완료 |

### DS (총판) Settlement View API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/ds/settlements` | 내 정산 목록 |
| GET | `/api/ds/settlements/:id` | 정산 상세 |
| GET | `/api/ds/settlements/:id/pdf` | 정산서 PDF 다운로드 |

### Media Settlement View API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/media/settlements` | 내 정산 목록 |
| GET | `/api/media/settlements/:id` | 정산 상세 |

## 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| `SETTLEMENT_PERIOD` | 정산 주기: 월 1회 (전월 실적) |
| `AUTO_BATCH_DAY` | 자동 배치: 매월 1일 09:00 KST |
| `RECONCILIATION_THRESHOLD` | 대사 경고 임계값: ±1% |
| `RECONCILIATION_ERROR_THRESHOLD` | 대사 에러 임계값: ±1% 초과 |
| `UNIQUE_PERIOD_PER_ENTITY` | 동일 주체 동일 기간 정산은 1건만 |
| `APPROVED_ONLY_VISIBLE` | 총판/매체는 approved 이상만 조회 가능 |
| `REJECT_RETURNS_TO_DRAFT` | 거절 시 draft로 되돌아감 (재계산) |

## Notification 이벤트

| Event | 수신자 | 설명 |
|-------|--------|------|
| `SETTLEMENT_DRAFT_CREATED` | HQ Finance | 정산 draft 생성 |
| `SETTLEMENT_REVIEWED` | HQ Manager | 정산 검토 완료 |
| `SETTLEMENT_APPROVED` | DS / Media | 정산 승인 |
| `SETTLEMENT_REJECTED` | HQ Finance | 정산 거절 |
| `SETTLEMENT_PAID` | DS / Media | 지급 완료 |
| `RECONCILIATION_WARNING` | HQ Finance | 대사 불일치 경고 |
| `RECONCILIATION_ERROR` | HQ Finance + Manager | 대사 에러 |
