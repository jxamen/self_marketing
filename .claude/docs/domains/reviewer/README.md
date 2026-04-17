# Reviewer 도메인

> **최종 업데이트**: 2026-04-12

## 개요

리뷰어 포탈 — 실제 블로그 리뷰 채널을 관리하는 도메인.
100% 실참여 기반(합성 불가)이며, 리뷰어(RV)는 일반 End-User(EU)와 완전히 분리된 별도 사용자 풀이다.
쇼핑 체험단(Experience) 미션도 이 도메인에서 처리한다.

## 핵심 원칙

- **실명 인증 필수**: KYC (실명, 신분증, 출금 계좌) 완료 후에만 활동 가능
- **민감 데이터 암호화**: 이름, 계좌번호는 AES-GCM 암호화 저장, 주민등록번호는 SHA-256 해시만 보관
- **100% Real Participation**: 합성(synthetic) 참여 절대 불가, 모든 제출물은 실제 블로그 포스팅

## 책임

- 리뷰어 가입 + 승인 관리
- 주문 신청/배정 처리
- 포스팅 제출 + 자동/수동 검수
- Point Ledger (append-only 원장) 관리
- 출금 처리 (최소 5,000원, 주 1회 배치, 3.3% 원천징수)
- 포스팅 유지 관리 점검 (30일)
- 부정행위 감지 및 제재
- 쇼핑 체험단(Experience) 미션 처리

## 주요 기능

### 1. 리뷰어 가입 + 승인

- 실명, 블로그 URL, 출금 계좌 제출
- HQ Ops 수동 승인 (블로그 품질 확인)
- 승인 후 `active` 상태 전환

### 2. Tier 시스템

| Tier | 조건 | 혜택 |
|------|------|------|
| `new` | 가입 직후 | 기본 미션만 신청 가능 |
| `normal` | 5건 이상 완료 | 일반 미션 신청 가능 |
| `excellent` | 20건 이상 + 평균 평점 4.5+ | 우선 배정, 보너스 포인트 |
| `vip` | 50건 이상 + HQ 수동 지정 | 독점 미션, 최우선 배정 |

### 3. 주문 신청/배정

- 공개 주문 목록에서 리뷰어가 직접 신청
- HQ 또는 자동 매칭 시스템이 배정
- 배정 후 기한 내 포스팅 제출 필수

### 4. 포스팅 검수

- **Auto Check**: 크롤링 기반 자동 검증 (키워드 포함, 글자수, 사진 수)
- **Manual Review**: HQ Ops가 품질 수동 확인
- 결과: `approved` / `rejected` / `revision_requested`

### 5. Point Ledger (Append-Only 원장)

- 모든 포인트 변동은 추가 전용(insert-only), 수정/삭제 불가
- Balance는 Ledger 합산으로 산출 (캐시 별도 유지)
- 크레딧(적립), 출금, 환수(reclaim) 모두 기록

### 6. 출금

- 최소 출금 금액: **5,000 KRW**
- 배치 주기: **주 1회** (매주 월요일)
- 원천징수: **3.3%** (기타소득세 3% + 지방소득세 0.3%)
- Flow: 출금 신청 → RV-Ops 승인 → 세금 계산 → 은행 이체 → 완료

### 7. 포스팅 유지 관리 (Posting Health Check)

- 승인된 포스팅을 **30일간** 주기적 크롤링
- 삭제/비공개 감지 시 포인트 환수(reclaim)

### 8. 체험단(Experience) 미션

- 간단 미션 완료 → 체험단 신청 → 배정 → 구매 → 주문번호 제출 → 배송 → 수령 → 리뷰 제출 → 검증 → 리워드

### 9. Fraud Detection

| Code | 설명 |
|------|------|
| `DUP_BLOG` | 동일 블로그 중복 등록 |
| `DUP_IP` | 동일 IP에서 다수 계정 |
| `DUP_DEVICE` | 동일 기기에서 다수 계정 |
| `CONTENT_COPY` | 포스팅 내용 표절/복사 |
| `FAKE_SCREENSHOT` | 스크린샷 위조 감지 |
| `DELETED_EARLY` | 승인 직후 포스팅 삭제 |

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `reviewers` | 리뷰어 기본 정보 (KYC, 상태, tier) |
| `reviewer_blogs` | 리뷰어 등록 블로그 목록 |
| `reviewer_tiers` | Tier 변경 이력 |
| `reviewer_applications` | 주문 신청 내역 |
| `reviewer_assignments` | 배정 내역 (주문-리뷰어 매핑) |
| `reviewer_submissions` | 포스팅 제출 내역 (URL, 스크린샷) |
| `reviewer_reviews` | 검수 결과 (auto/manual) |
| `reviewer_points` | Point Ledger (append-only) |
| `reviewer_balances` | 잔액 캐시 (Ledger 합산 스냅샷) |
| `withdrawals` | 출금 요청 및 처리 내역 |
| `reviewer_tax_records` | 원천징수 세금 기록 |
| `posting_health_checks` | 포스팅 유지 크롤링 결과 |
| `reviewer_fraud_events` | 부정행위 감지 이벤트 |
| `experience_applications` | 체험단 신청 내역 |
| `order_mission_slots` | 주문별 리뷰어 슬롯 관리 |

## 도메인 의존성

- **← orders**: 주문 정보 참조, 배정 대상 조회
- **← participation**: 실참여 기록 전달
- **→ notifications**: 배정/검수/출금 결과 알림
- **→ charge**: 리뷰어 리워드 비용 차감 (간접)

## 기술 스택

- **Cloudflare Workers**: 리뷰어 API, 검수 로직
- **D1**: 리뷰어 데이터, Ledger, 배정 기록
- **KV**: 리뷰어 세션, 잔액 캐시
- **R2**: 스크린샷 이미지 저장
- **Queues**: 포스팅 크롤링 작업, 출금 배치 처리
