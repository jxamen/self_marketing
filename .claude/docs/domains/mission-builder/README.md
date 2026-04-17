# Mission Builder 도메인

> **최종 업데이트**: 2026-04-12

## 개요

No-code 미션 페이지 빌더 도메인.
블록 기반 에디터로 미션 수행 페이지를 구성하며, 각 블록은 참여 로직(participation logic)과 연결된다.
버전 관리, 롤백, 템플릿 시스템을 지원하고, 이미지 검증은 Rocky 서버(OpenCV)를 통해 처리한다.

## 핵심 원칙

- **블록 기반 조합**: 17+ 블록 타입을 드래그 앤 드롭으로 조합
- **로직 바인딩**: 각 블록은 participation logic과 연결 가능
- **버전 스냅샷**: 모든 변경은 버전으로 관리, 언제든 롤백 가능
- **KV 캐시 우선**: 퍼블리시된 페이지는 KV에 캐시, D1은 fallback

## 책임

- 미션 페이지 CRUD (블록 트리 구성)
- 블록 타입 레지스트리 관리
- 버전 관리 + 롤백
- 템플릿 시스템 (미션 타입별 기본 템플릿)
- 페이지 퍼블리시 + KV 캐시 관리
- 이미지 검증 (Rocky 서버 연동)

## 주요 기능

### 1. 블록 타입 (17+ Types)

| # | Block Type | 설명 | 참여 로직 연결 |
|---|-----------|------|----------------|
| 1 | `IMAGE` | 이미지 표시 | - |
| 2 | `TEXT` | 텍스트 콘텐츠 | - |
| 3 | `QUIZ_INPUT` | 퀴즈 입력 필드 | `QUIZ_ANSWER` |
| 4 | `KEYWORD_HINT` | 키워드 힌트 표시 | `SEARCH_AND_CLICK` |
| 5 | `EXTERNAL_BUTTON` | 외부 링크 버튼 | `CLICK_REQUIRED` |
| 6 | `CAPTURE_UPLOAD` | 스크린샷 업로드 | - |
| 7 | `CHECKLIST` | 체크리스트 항목 | `CLICK_REQUIRED` |
| 8 | `DIVIDER` | 구분선 | - |
| 9 | `SPACER` | 여백 | - |
| 10 | `STEP_CARD` | 단계별 안내 카드 | - |
| 11 | `INSTRUCTION_LIST` | 안내 목록 | - |
| 12 | `BRAND_NAME_DISPLAY` | 브랜드명 표시 | - |
| 13 | `COPY_BUTTON` | 텍스트 복사 버튼 | `KEY_INPUT` |
| 14 | `DEEP_LINK_BUTTON` | 앱 딥링크 버튼 | `PATH_VALIDATION` |
| 15 | `WARNING_NOTICE` | 경고/주의 문구 | - |
| 16 | `CAPTURE_UPLOAD_WITH_SUBMIT` | 캡처 업로드 + 제출 | 이미지 검증 트리거 |
| 17 | `VIDEO` | 동영상 (P1) | `DWELL_TIME` |
| 18 | `COUNTDOWN` | 카운트다운 타이머 (P1) | `DWELL_TIME` |

### 2. 블록-로직 바인딩

각 블록은 0~N개의 participation logic과 바인딩 가능:
- 블록 렌더링 시 바인딩된 로직의 client-side 검증 코드 로드
- 사용자 인터랙션 데이터를 로직 검증에 전달
- 모든 바인딩 로직 통과 시 다음 블록/단계 진행

### 3. 버전 관리

- 페이지 저장 시 자동 버전 스냅샷 생성
- 블록 트리 전체를 JSON으로 직렬화하여 저장
- 이전 버전으로 롤백 가능
- 현재 퍼블리시된 버전 추적

### 4. 템플릿 시스템

미션 타입별 기본 블록 구성 제공:

| Template | 블록 구성 | 미션 타입 |
|----------|-----------|-----------|
| `NAVER_PLACE_QUIZ` | STEP_CARD → KEYWORD_HINT → EXTERNAL_BUTTON → QUIZ_INPUT | 네이버 플레이스 퀴즈 |
| `SHOP_SEARCH` | INSTRUCTION_LIST → KEYWORD_HINT → EXTERNAL_BUTTON → CAPTURE_UPLOAD_WITH_SUBMIT | 쇼핑 검색 |
| `NAVER_PLACE_SAVE` | STEP_CARD(×3) → BRAND_NAME_DISPLAY → EXTERNAL_BUTTON → DEEP_LINK_BUTTON → CAPTURE_UPLOAD → CHECKLIST → WARNING_NOTICE (9 blocks) | 네이버 플레이스 저장 |
| `NAVER_PLACE_BLOG_REVIEW` | STEP_CARD → INSTRUCTION_LIST → KEYWORD_HINT → EXTERNAL_BUTTON → CAPTURE_UPLOAD_WITH_SUBMIT | 네이버 블로그 리뷰 |

### 5. 이미지 검증 (Rocky Server)

- 사용자가 캡처 이미지 업로드
- Rocky 서버(OpenCV 기반)에 직접 전송
- Template matching, ORB/SIFT feature detection으로 검증
- Pass/Fail 결과를 D1에 저장

## 핵심 엔티티

| 테이블 | 설명 |
|--------|------|
| `mission_pages` | 미션 페이지 메타데이터 |
| `mission_page_versions` | 페이지 버전 스냅샷 (블록 트리 JSON) |
| `mission_page_blocks` | 페이지별 블록 구성 (현재 버전) |
| `mission_verifications` | 이미지 검증 결과 |
| `verification_templates` | 검증 템플릿 (기대 이미지, 설정) |

## 도메인 의존성

- **← products**: 상품별 미션 페이지 연결
- **← participation**: 블록에 바인딩되는 참여 로직
- **→ notifications**: 검증 실패 시 알림

## 기술 스택

- **Cloudflare Workers**: 페이지 빌더 API, 블록 렌더링
- **D1**: 페이지 메타데이터, 블록 구성, 검증 결과
- **KV**: 퍼블리시된 페이지 캐시 (블록 트리 + 로직 바인딩)
- **R2**: 블록 이미지 에셋, 검증 스크린샷
- **Rocky Server**: OpenCV 기반 이미지 검증 (외부)
