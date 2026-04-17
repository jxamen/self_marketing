# Products 도메인

> **최종 업데이트**: 2026-04-12

## 개요

Products 도메인은 **미션 상품**의 등록·관리와 **미션 타입 레지스트리**, **참여 로직 조합**을 담당한다. 본사(HQ)가 상품을 생성하고 원가·정책을 설정하면, 총판(DS)이 재판매 가격을 설정하여 클라이언트에게 진열하는 구조이다.

## 책임 범위

- 미션 상품 등록·수정·비활성화 (HQ only)
- 미션 타입 레지스트리 (MissionType Adapter Pattern)
- 총판별 판매 상품 진열 및 가격 설정 (DS-Admin)
- 참여 로직 모듈 레지스트리 관리
- 상품별 로직 조합 설정 (순서·파라미터)
- 기본 실참여율(fulfillment ratio) 설정
- 제한 정책(limit policy) 기본값 연결

## 미션 타입

| 미션 코드 | 설명 | Phase |
|-----------|------|-------|
| `NAVER_PLACE_QUIZ` | 네이버 플레이스 퀴즈 맞추기 | P0 (MVP) |
| `NAVER_PLACE_SAVE` | 플레이스 저장(즐겨찾기) | P0 (MVP) |
| `SHOP_VISIT` | 쇼핑 페이지 방문 (체류시간 조건) | P0 (MVP) |
| `SHOP_WISH` | 상품 찜하기 | P0 (MVP) |
| `SHOP_EXPERIENCE` | 가구매 체험단 (복합미션 전용) | P0 (MVP) |
| `SNS_FOLLOW` | SNS 팔로우 | P1 |
| `NAVER_BLOG_READ` | 네이버 블로그 읽기 | P1 |
| `CUSTOM_URL_VISIT` | 커스텀 URL 방문 | P2 |

### MissionType Registry Pattern
- 각 미션 타입은 **어댑터 패턴**으로 구현
- 신규 미션 타입 추가 시 어댑터만 등록하면 시스템 확장 가능
- 어댑터는 참여 검증 로직, 결과 콜백 형식, 보상 조건 등을 정의

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `products` | 미션 상품 (원가, 하한가, 기본 정책 포함) |
| `distributor_products` | 총판별 판매 상품 (판매가, 노출 여부) |
| `participation_logics` | 참여 로직 모듈 레지스트리 |
| `product_logics` | 상품별 로직 조합 (순서, 파라미터 오버라이드) |
| `limit_policies` | 참여 제한 정책 |
| `time_distribution_policies` | 시간대별 분배 프로파일 |

## 단가 구조

```
[HQ 원가(base_cost)]
       │
       ▼
[HQ 하한가(min_price)] ── 총판이 이 이하로는 못 팖
       │
       ▼
[총판 판매가(sale_price)] ── 하한 이상 자유 설정
       │
       ▼
[클라이언트 결제액]

총판 수익 = (sale_price - base_cost) x quantity - 수수료
```

## 관련 시스템

- **orders**: 상품 기반 주문 생성, fulfillment_ratio 스냅샷
- **participation**: 로직 조합 기반 참여 검증
- **distributors**: 총판별 상품 진열 및 가격 설정
- **mission-builder**: 미션 타입별 참여 페이지 구성
- **media**: 매체 소스와 상품 연결 (optional)
- **ranking**: 상품 기반 랭킹 추적 대상 등록

## 메뉴 구조

### HQ-Admin
- 상품 관리 > 상품 목록 / 상품 등록 / 미션 타입 관리
- 참여 로직 > 로직 모듈 목록 / 로직 조합 설정
- 정책 관리 > 제한 정책 / 시간 분배 정책 / 기본 실참여율

### DS-Admin
- 상품 관리 > 진열 상품 목록 / 판매가 설정

## 관련 문서

- [business-flow.md](business-flow.md) — 상품 관리 비즈니스 플로우
- [data-structure.md](data-structure.md) — DB 스키마 및 API 엔드포인트
- [리워드플랫폼 기획문서](../../../../리워드플랫폼_기획문서.md) — 4.1 미션 시스템
