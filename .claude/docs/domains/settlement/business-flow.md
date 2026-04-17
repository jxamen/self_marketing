# Settlement 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 월별 정산 실행 플로우

```
HQ 관리자 / 자동 배치            시스템                        D1
──────────────────────            ──────                        ──
1. 정산 실행 트리거
   (수동 or 매월 1일 자동)
   대상 기간: 전월 1일~말일
        │
        ▼
                         2. 주문 데이터 집계
                            - 기간 내 완료 주문 조회
                            - 총판별 그룹핑
                            - 매체별 그룹핑
                                  │
                                  ▼
                         3. 총판 정산 계산 ──────→ settlements INSERT
                            per distributor:        (status: draft)
                            - client_payment 합산
                            - hq_cost 계산
                            - pg_fee 계산
                            - revenue 산출
                                  │
                                  ▼
                         4. 매체 정산 계산 ──────→ media_settlements INSERT
                            per media:              (status: draft)
                            - participation_count 집계
                            - unit_price 적용
                            - payable 산출
                                  │
                                  ▼
                         5. Reconciliation
                            - charge_requests 대사
                            - credit_ledger 대사
                            - 불일치 항목 플래깅
                                  │
                                  ▼
                         6. 정산 리포트 생성
                            (draft 상태)
```

### 총판 정산 계산 예시

```
총판 A - 2026년 3월 정산
─────────────────────────────────────────
클라이언트 결제액 합계:      10,000,000원
  - 클라이언트 X 주문:       6,000,000원
  - 클라이언트 Y 주문:       4,000,000원

HQ 비용:                    -6,500,000원
  - 참여 3,250건 × 단가 2,000원

PG 수수료:                    -330,000원
  - 결제액 × 3.3%

─────────────────────────────────────────
총판 수익:                    3,170,000원
```

### 매체 정산 계산 예시

```
매체 B - 2026년 3월 정산
─────────────────────────────────────────
유효 참여 건수:                   5,200건
단가 (CPA):                      300원/건

─────────────────────────────────────────
매체 지급액:                  1,560,000원
```

## 2. 정산 승인 플로우

```
시스템 (draft 생성)        HQ Finance             HQ Manager
──────────────────        ──────────             ──────────
1. draft 정산 생성
        │
        ▼
   알림: 정산 검토 요청 ──→ 2. 정산 내역 검토
                              - 금액 확인
                              - 대사 결과 확인
                              - 불일치 해결
                                   │
                              ┌────┴────┐
                              ▼         ▼
                         수정 필요    검토 완료
                              │         │
                              ▼         ▼
                         금액 조정   status: reviewed ──→ 3. 최종 승인
                         (재계산)                            │
                                                        ┌────┴────┐
                                                        ▼         ▼
                                                   approved   rejected
                                                        │      (사유)
                                                        ▼
                                                   status: approved
                                                        │
                                                        ▼
                                                   지급 처리
                                                   status: paid
```

### 정산 상태 머신

```
┌─────────┐
│  draft  │
└────┬────┘
     │ review
     ▼
┌──────────┐
│ reviewed │
└────┬─────┘
┌────┴────┐
▼         ▼
┌────────┐ ┌──────────┐
│approved│ │ rejected │
└───┬────┘ └─────┬────┘
    │            │
    ▼            ▼
┌──────┐   ┌─────────┐
│ paid │   │  draft  │ (재계산)
└──────┘   └─────────┘
```

## 3. Reconciliation (대사) 플로우

```
정산 데이터                    원본 데이터
──────────                    ──────────

settlements                   charge_requests
  .total_client_payment  ←→   SUM(approved charge amounts) per distributor
                              for period

settlements                   client_credit_ledger
  .total_hq_cost         ←→   SUM(ORDER_DEBIT) per distributor orders
                              for period

media_settlements             participation_logs
  .participation_count   ←→   COUNT(valid participations) per media
                              for period
```

### 대사 결과 처리

| 결과 | 액션 |
|------|------|
| 일치 | 정상 진행 |
| 불일치 (±1% 이내) | 경고 플래그 + 진행 가능 |
| 불일치 (±1% 초과) | 에러 플래그 + 수동 해결 필수 |

## 4. 자동 배치 스케줄

```
매월 1일 09:00 KST
      │
      ▼
┌─────────────────────────┐
│ Queue: settlement_batch │
│                         │
│ 1. 전월 주문 데이터 집계 │
│ 2. 총판 정산 계산        │
│ 3. 매체 정산 계산        │
│ 4. Reconciliation       │
│ 5. Draft 생성            │
│ 6. HQ 알림 발송          │
└─────────────────────────┘
```

## 5. 총판/매체 정산 조회 플로우

```
총판(DS) / 매체                시스템
──────────────                ──────
1. 내 정산 목록 조회 ──────→ 본인 소속 정산만 반환
                              (status: approved | paid만 노출)
        │
2. 정산 상세 조회 ──────────→ 금액 상세 + 주문 내역
        │
3. 정산서 다운로드 ─────────→ PDF 생성/반환
```
