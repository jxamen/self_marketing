# Auth 도메인

> **최종 업데이트**: 2026-04-12

## 개요

Auth 도메인은 플랫폼 전체의 **인증(Authentication)**과 **인가(Authorization)**를 담당한다. 이메일 기반 회원가입, 이메일 인증, JWT 세션 관리, 역할 기반 접근 제어(RBAC)를 핵심으로 하며, 민감 작업에 대한 2FA/OTP 재인증까지 포함한다.

## 책임 범위

- 이메일 회원가입 및 이메일 인증 (NCP Cloud Outbound Mailer)
- JWT 기반 인증 (Access Token + Refresh Token)
- 비밀번호 재설정 (이메일 링크 방식)
- RBAC 기반 역할·권한 관리 (10개 역할)
- HQ-Admin 2FA (TOTP)
- 리뷰어 민감 데이터 접근 시 OTP 재인증
- 사용자 상태 관리 (invited → active → suspended → blocked)
- 발송 로그 관리 (D1 저장)

## 주요 기능

| 기능 | 우선순위 | 설명 |
|------|----------|------|
| 이메일 회원가입 + 인증 | P0 | 모든 사용자 대상. 미인증 시 로그인 차단 |
| JWT 세션 | P0 | Access Token (단기) + Refresh Token (장기) |
| 비밀번호 재설정 | P0 | 이메일 링크 (토큰 유효기간 24시간) |
| NCP Cloud Outbound Mailer 연동 | P0 | 트랜잭셔널 이메일 발송 전담 |
| 발송 실패 재시도 | P0 | Cloudflare Queues, 최대 3회 |
| RBAC 10개 역할 | P0 | 역할별 접근 범위 분리 |
| HQ-Admin 2FA | P0 | TOTP 기반 2단계 인증 |
| OTP 재인증 (리뷰어 민감 데이터) | P0 | RV-Ops 승인 인원만, 감사 로그 기록 |
| 이메일 템플릿 관리 | P1 | 총판별 로고·색상 치환 |
| 발송 통계 대시보드 | P1 | 일별 발송량, 성공/실패율 |

## 핵심 역할 (RBAC)

| # | 역할 | 약어 | 주요 접근 범위 |
|---|------|------|----------------|
| 1 | 본사 관리자 | HQ-Admin | 전체 시스템 전권 |
| 2 | 총판 관리자 | DS-Admin | 본인 총판 데이터만 |
| 3 | 클라이언트 | CL | 총판 쇼핑몰 + 대시보드 |
| 4 | 최종 참여자 | EU | 웹 랜딩 페이지 |
| 5 | 본사 운영자 | HQ-Ops | 본사 관리자 (운영 권한) |
| 6 | 매체 사용자 | MD-User | 매체 포탈 (본인 매체만) |
| 7 | 리뷰어 | RV | 리뷰어 포탈 (본인 계정만) |
| 8 | 리뷰어 매니저 | RV-Ops | HQ 어드민 리뷰어 관리 섹션 |
| 9 | 재무 담당자 | Finance-Ops | HQ 어드민 충전/세금계산서 섹션 |
| 10 | 매체 API 제공자 | MP (System) | 서버 대 서버 API |

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `users` | 전체 사용자 (참여자 포함) |
| `reviewers` | 리뷰어 프로필 (역할별 확장 테이블) |
| `media_users` | 매체 포탈 사용자 계정 |
| `reviewer_sessions` | 리뷰어 포탈 세션 |
| `media_sessions` | 매체 포탈 세션 |

## 이메일 유형

| 유형 코드 | 설명 |
|-----------|------|
| `VERIFY_EMAIL` | 가입 시 이메일 인증 |
| `RESET_PASSWORD` | 비밀번호 재설정 링크 |
| `CHARGE_NOTIFICATION` | 충전 상태 변경 알림 |
| `ORDER_NOTIFICATION` | 주문 상태 변경 알림 |
| `SETTLEMENT_REPORT` | 월별 정산 확정 알림 |
| `REVIEWER_STATUS` | 리뷰어 승인/반려, 검수 결과 |

## 관련 시스템

- **모든 도메인**: JWT 인증 및 RBAC 권한 체크에 의존
- **notifications**: 이메일 채널을 통한 알림 발송
- **distributors**: 총판별 이메일 템플릿 (로고·색상 치환)
- **reviewer**: 리뷰어 가입 승인/거절, 민감 데이터 접근 제어
- **charge**: 충전 관련 이메일 알림

## 메뉴 구조

### HQ-Admin
- 회원 관리 > 사용자 목록 / 역할 관리 / 초대 관리
- 시스템 설정 > 이메일 템플릿 / 발송 통계 / 보안 정책 (2FA)

### 각 포탈 공통
- 로그인 / 회원가입 / 비밀번호 재설정

## 관련 문서

- [business-flow.md](business-flow.md) — 인증 비즈니스 플로우
- [data-structure.md](data-structure.md) — DB 스키마 및 API 엔드포인트
- [리워드플랫폼 기획문서](../../../../리워드플랫폼_기획문서.md) — 4.18 회원가입 및 인증 정책
