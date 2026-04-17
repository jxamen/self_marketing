# Charge 도메인

> **최종 업데이트**: 2026-04-12

## 개요

클라이언트(B2B) 선충전 시스템 및 세금계산서 관리 도메인.
클라이언트가 서비스 이용 전 크레딧을 선충전하고, 주문 시 잔액에서 차감하는 구조.
충전 요청에 대해 3가지 독립 확인(입금 확인, 계산서 발행, 승인)을 거치며, **승인(approve) 시점에 잔액에 반영**된다.

## 핵심 원칙

- **3-Check 독립 처리**: `payment_confirmed`, `invoice_issued`, `approved` — 순서 무관, 각각 독립 수행
- **승인 = 잔액 반영**: `approved` 체크 완료 시점에만 credit ledger에 기록
- **VAT 분리**: 공급가액과 부가세(10%) 별도 관리
- **Append-Only Ledger**: 크레딧 원장은 추가 전용

## 책임

- 충전 요청 접수 및 상태 관리
- 3단계 독립 확인 처리 (입금, 계산서, 승인)
- 크레딧 원장(Ledger) 관리
- 잔액 조회 및 차감
- 세금계산서 발행/관리
- 장기 미처리 건 에스컬레이션
- 환불 처리 (주문 취소 시 자동 환급)

## 주요 기능

### 1. 충전 요청

- 클라이언트 또는 총판(DS)이 충전 요청 생성
- 공급가액 입력 시 VAT(10%) 자동 계산
- 총 결제 금액 = 공급가액 + VAT

### 2. 3-Check 시스템

| Check | 설명 | 권한(RBAC) | 독립성 |
|-------|------|------------|--------|
| `payment_confirmed` | 입금 확인 | `charge.payment_confirm` | 다른 체크와 무관하게 수행 가능 |
| `invoice_issued` | 세금계산서 발행 | `charge.invoice_issue` | 다른 체크와 무관하게 수행 가능 |
| `approved` | 최종 승인 (잔액 반영 트리거) | `charge.approve` | 다른 체크와 무관하게 수행 가능 |

> **중요**: 3개 체크는 어떤 순서로든 수행 가능하며, `approved` 시점에 잔액이 반영된다.

### 3. Credit Ledger

- Append-only 원장
- 충전(CHARGE), 주문 차감(ORDER_DEBIT), 환불(REFUND), 수동 조정(ADJUSTMENT)
- Balance = SUM(ledger amounts)

### 4. 잔액 부족 시

- 주문 생성 시 잔액 검증
- 부족 시 `402 INSUFFICIENT_CREDIT` 반환
- 클라이언트에게 충전 안내

### 5. Finance-Ops 역할

| 권한 | 설명 |
|------|------|
| `charge.payment_confirm` | 입금 확인 처리 |
| `charge.invoice_issue` | 세금계산서 발행/연결 |
| `charge.approve` | 충전 최종 승인 |

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `charge_requests` | 충전 요청 (3-check 상태 포함) |
| `charge_request_logs` | 충전 요청 상태 변경 이력 |
| `client_credit_ledger` | 크레딧 원장 (append-only) |
| `client_balances` | 잔액 캐시 |
| `tax_invoices` | 세금계산서 |

## 도메인 의존성

- **← distributors**: 총판/클라이언트 정보 참조
- **← orders**: 주문 시 잔액 차감, 취소 시 환불
- **→ notifications**: 충전 상태 변경 알림
- **→ settlement**: 정산 시 충전 내역 참조

## 기술 스택

- **Cloudflare Workers**: 충전 API, 잔액 검증
- **D1**: 충전 요청, Ledger, 세금계산서
- **KV**: 잔액 캐시 (빠른 조회)
- **Queues**: 에스컬레이션 알림, 자동 만료 처리
