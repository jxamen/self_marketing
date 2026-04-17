# Participation 도메인

> **최종 업데이트**: 2026-04-12

## 개요

참여 로직 조합 시스템, 제한 정책, 봇 감지를 담당하는 핵심 도메인.
상품(미션)별로 다양한 참여 로직을 조합하고, 실시간 봇 탐지 및 identity 기반 제한 정책을 적용한다.

## 책임

- 모듈형 참여 로직 시스템 관리 (12가지 로직 타입)
- Client 수집 + Server 검증의 이중 검증(Dual Validation)
- Identity vector 기반 중복/제한 정책
- Bot detection 시그널 수집 및 스코어링
- 시간대별 참여 분포 제어 (Time Distribution)

## 주요 기능

### 1. 모듈형 로직 시스템 (12 Types)

| # | Logic Type | 설명 | 검증 위치 |
|---|-----------|------|-----------|
| 1 | `DWELL_TIME` | 페이지 체류 시간 측정 | Client + Server |
| 2 | `SCROLL_DEPTH` | 스크롤 깊이 도달 확인 | Client + Server |
| 3 | `CLICK_REQUIRED` | 특정 요소 클릭 필수 | Client + Server |
| 4 | `SEARCH_AND_CLICK` | 검색 후 특정 결과 클릭 | Client + Server |
| 5 | `BACK_PREVENTION` | 뒤로가기 방지/감지 | Client |
| 6 | `PATH_VALIDATION` | 지정된 경로 순서 검증 | Server |
| 7 | `MOUSE_BEHAVIOR` | 마우스 움직임 자연스러움 검증 | Client + Server |
| 8 | `DEVICE_CONSISTENCY` | 기기 정보 일관성 확인 | Server |
| 9 | `KEY_INPUT` | 키보드 입력 패턴 검증 | Client + Server |
| 10 | `QUIZ_ANSWER` | 퀴즈/질문 정답 확인 | Server |
| 11 | `GEO_CHECK` | 위치 정보 검증 | Server |
| 12 | `NAVER_PLACE_SAVE` | 네이버 플레이스 저장 확인 | Server |

### 2. Dual Validation (이중 검증)

```
Client (브라우저/앱)          Server (Worker)
─────────────────────        ─────────────────
1. 로직 스텝 실행              
2. 행동 데이터 수집            
3. Client-side 검증 통과       
4. 데이터 전송 ──────────────→ 5. Server-side 재검증
                               6. 시그니처 대조
                               7. 타임스탬프 검증
                               8. 결과 판정
```

### 3. Identity Vectors (신원 벡터)

| Vector | 설명 | 저장소 |
|--------|------|--------|
| `ip` | 클라이언트 IP (Cloudflare CF-Connecting-IP) | D1 + KV |
| `adid` | 광고 식별자 (GAID/IDFA) | D1 |
| `fingerprint` | 브라우저/기기 핑거프린트 | D1 + KV |
| `account` | 플랫폼 계정 ID | D1 |
| `phone_hash` | 전화번호 SHA-256 해시 | D1 |

### 4. Bot Detection Signals (12 Types)

| # | Signal | 설명 |
|---|--------|------|
| 1 | `TIMING_ANOMALY` | 비정상적으로 빠른/느린 반응 시간 |
| 2 | `LINEAR_MOUSE` | 직선 마우스 이동 (봇 패턴) |
| 3 | `NO_SCROLL_VARIANCE` | 스크롤 속도 변동 없음 |
| 4 | `HEADLESS_DETECTED` | Headless 브라우저 감지 |
| 5 | `FINGERPRINT_MISMATCH` | 핑거프린트 불일치 |
| 6 | `MULTI_IDENTITY` | 동일 기기에서 다수 계정 |
| 7 | `GEO_IMPOSSIBLE` | 물리적 불가능한 위치 이동 |
| 8 | `TIMEZONE_MISMATCH` | 타임존과 IP 위치 불일치 |
| 9 | `REPEAT_PATTERN` | 반복적 행동 패턴 |
| 10 | `WEBDRIVER_FLAG` | WebDriver 속성 감지 |
| 11 | `CANVAS_ANOMALY` | Canvas 핑거프린트 이상 |
| 12 | `AUTOMATION_TOOL` | 자동화 도구 시그니처 |

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `participation_logics` | 로직 타입 정의 및 기본 설정 |
| `product_logics` | 상품별 로직 조합 (순서, 파라미터) |
| `limit_policies` | 제한 정책 (일일/주간/월간/전체) |
| `identity_counters` | Identity vector별 참여 카운터 |
| `suspicious_activities` | 의심 활동 기록 |
| `blacklists` | 차단 목록 (IP, fingerprint, account 등) |

## 도메인 의존성

- **← products**: 상품별 로직 조합 설정
- **← orders**: 주문에 대한 참여 실행
- **→ notifications**: 봇 감지 시 알림 발송
- **→ reviewer**: 리뷰어 참여 기록 전달

## 기술 스택

- **Cloudflare Workers**: 참여 검증 로직 실행
- **D1**: 참여 기록, 로직 설정 저장
- **KV**: Identity counter 캐시, 실시간 제한 체크
- **Durable Objects**: 동시 참여 제어, Rate limiting
