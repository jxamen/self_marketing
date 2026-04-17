# Distributors 도메인

> **최종 업데이트**: 2026-04-12

## 개요

Distributors 도메인은 **총판(대리점) 관리** 및 **화이트라벨(White-label) 멀티 도메인** 운영을 담당한다. 각 총판은 독자 도메인으로 자체 브랜드 쇼핑몰을 운영하며, 본사 상품을 재판매하는 구조이다. 총판의 권한은 **재판매 가격 설정만 가능**하며, 그 외 모든 설정은 본사(HQ) 전용이다.

## 책임 범위

- 총판 등록·관리·해지 (HQ only)
- 멀티 도메인 라우팅 (Host 헤더 기반 `distributor_id` 매핑)
- 화이트라벨 테마 시스템 (스타일 프리셋 + 오버라이드)
- TLS 인증서 자동 발급 (Let's Encrypt / ACME)
- 총판별 CSS Variables 런타임 적용 (SSR)
- 총판 정산 (월 배치)

## 핵심 기능

| 기능 | 우선순위 | 설명 |
|------|----------|------|
| 총판 CRUD | P0 | HQ가 총판 생성/수정/해지 |
| 멀티 도메인 라우팅 | P0 | Host 헤더 → distributor_id 매핑 |
| TLS 자동화 | P0 | ACME 챌린지 → 인증서 자동 발급 |
| 스타일 프리셋 시스템 | P0 | 8종 사전 제공, 프리셋 갤러리에서 선택 |
| 페이지별 스타일 오버라이드 | P0 | 가입/로그인/메인/상품/주문/미션 페이지별 커스텀 |
| SSR 테마 주입 | P0 | 요청 호스트 → 테마 JSON → CSS Variables 렌더 |
| 비주얼 스타일 에디터 | P1 | 실시간 미리보기 + 컬러 피커 + 폰트 셀렉터 |
| 용어 사전 (White-label) | P1 | 미션, 보상 등 용어를 총판별 치환 |
| 다국어 (i18n) | P2 | 용어 사전 기반 |

## 스타일 프리셋 (8종)

| 프리셋 코드 | 톤/무드 | 주요 컬러 | 폰트 |
|-------------|---------|-----------|------|
| `MINIMAL_LIGHT` | 미니멀/클린 | #333/흰 | Pretendard |
| `MINIMAL_DARK` | 다크 모드 | #F5F5F5/다크그레이 | Pretendard |
| `BRAND_ORANGE` | 에너지/활력 | 주황+진회색 | Noto Sans KR |
| `BRAND_BLUE` | 신뢰/전문 | 파랑+네이비 | Spoqa Han Sans |
| `PASTEL_WARM` | 따뜻한/친근 | 코랄+아이보리 | Nanum Square |
| `PREMIUM_GOLD` | 프리미엄/고급 | 골드+블랙 | Noto Serif KR |
| `NEON_POP` | 트렌디/젊은 | 네온+다크 | Montserrat |
| `CORPORATE` | 기업/공식 | 네이비+그레이 | Inter |

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `distributors` | 총판 기본 정보 (도메인, 수수료율, 상태) |
| `distributor_themes` | 총판별 테마 설정 (프리셋 + 오버라이드) |
| `style_presets` | 스타일 프리셋 정의 (디자인 토큰 JSON) |
| `distributor_products` | 총판별 판매 상품 (가격 설정) |

## 관련 시스템

- **auth**: 총판 관리자 계정 발급, JWT의 `distributor_id` 주입
- **products**: 총판별 상품 진열 및 가격 설정
- **orders**: 주문의 소속 총판, 매출/수수료 계산
- **charge**: 총판 충전 요청
- **settlement**: 총판 월 정산
- **notifications**: 총판 관련 알림

## 메뉴 구조

### HQ-Admin
- 총판 관리 > 총판 목록 / 총판 등록 / 도메인 관리 / 테마 설정 / 정산 관리

### DS-Admin
- 대시보드 > 매출 현황
- 상품 관리 > 판매가 설정
- 주문 관리 > 주문 목록 / 참여 로그
- 충전 > 충전 요청 / 잔액 조회
- 정산 > 정산 현황

## 관련 문서

- [business-flow.md](business-flow.md) — 총판 비즈니스 플로우
- [data-structure.md](data-structure.md) — DB 스키마 및 API 엔드포인트
- [리워드플랫폼 기획문서](../../../../리워드플랫폼_기획문서.md) — 9장 총판 관리 시스템
