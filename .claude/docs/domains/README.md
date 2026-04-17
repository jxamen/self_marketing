# 도메인 관계도

> **최종 업데이트**: 2026-04-12

## 전체 도메인 맵

```
                         ┌──────────────┐
                         │     auth     │
                         │ (인증/인가)   │
                         └──────┬───────┘
                                │
            ┌───────────────────┼───────────────────┐
            ▼                   ▼                   ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │  products    │  │ distributors │  │    media     │
    │ (상품/미션)   │  │ (총판/화이트) │  │ (매체 연동)   │
    └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
           │                 │                  │
           ▼                 ▼                  ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │   orders     │  │   charge     │  │  settlement  │
    │ (주문/비율)   │  │ (충전/계산서) │  │ (정산)        │
    └──────┬───────┘  └──────────────┘  └──────────────┘
           │
    ┌──────┴───────┐
    ▼              ▼
┌──────────┐ ┌──────────────┐
│participa-│ │mission-      │
│tion      │ │builder       │
│(참여로직) │ │(페이지빌더)   │
└──────┬───┘ └──────────────┘
       │
       ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  reviewer    │  │notifications │  │   ranking    │
│ (리뷰어)     │  │ (알림)        │  │ (랭킹 추적)   │
└──────────────┘  └──────────────┘  └──────────────┘
```

## 도메인 목록

| # | 도메인 | 설명 | 핵심 테이블 |
|---|--------|------|-------------|
| 1 | [auth](auth/) | 인증/인가, JWT, RBAC, 이메일 인증 | users |
| 2 | [products](products/) | 상품(미션 상품), 미션 타입 레지스트리 | products, distributor_products |
| 3 | [orders](orders/) | 주문, 실참여/합성 비율, 상태 머신 | orders, participation_logs |
| 4 | [distributors](distributors/) | 총판 관리, 멀티 도메인, 화이트라벨 | distributors, distributor_themes |
| 5 | [participation](participation/) | 참여 로직 조합, 제한 정책, 봇 감지 | participation_logics, product_logics, limit_policies |
| 6 | [media](media/) | 매체 연동, 어댑터, 매체 포탈 | media_sources, media_users, media_settlements |
| 7 | [notifications](notifications/) | 알림 채널, 규칙, 에스컬레이션 | notification_channels, notification_rules, notification_logs |
| 8 | [ranking](ranking/) | 플레이스/쇼핑 랭킹 수집·추적 | ranking_targets, ranking_snapshots |
| 9 | [reviewer](reviewer/) | 리뷰어 포탈, 검수, 포인트, 환급 | reviewers, reviewer_assignments, reviewer_points, withdrawals |
| 10 | [charge](charge/) | 클라이언트 충전, 세금계산서 | charge_requests, client_credit_ledger, tax_invoices |
| 11 | [mission-builder](mission-builder/) | 미션 페이지 빌더, 블록 시스템 | mission_pages, mission_page_blocks |
| 12 | [settlement](settlement/) | 정산, 총판/매체 수익 계산 | settlements, media_settlements |

## 도메인 간 의존 관계

- `orders` → `products`, `distributors`, `charge` (잔액 차감)
- `participation` → `orders`, `products` (로직 조합)
- `reviewer` → `orders` (배정), `participation` (실참여 기록)
- `notifications` → 거의 모든 도메인 (이벤트 소비)
- `settlement` → `orders`, `distributors`, `media`
- `mission-builder` → `products`, `participation` (로직 연결)
- `ranking` → `products` (추적 대상)
- `charge` → `distributors` (총판 충전), `notifications` (알림)

## 문서 표준

각 도메인 폴더는 3파일로 구성:
1. **README.md** — 개요, 책임, 주요 기능, 핵심 엔티티
2. **business-flow.md** — 비즈니스 플로우, 상태 머신, 시퀀스
3. **data-structure.md** — DB 스키마, API 엔드포인트, 비즈니스 규칙
