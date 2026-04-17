# Auth 도메인 — 비즈니스 플로우

> **최종 업데이트**: 2026-04-12

## 1. 회원가입 플로우 (Email Signup)

```
[사용자]                        [API Server]                   [NCP Mailer]         [D1]
   │                                │                              │                  │
   │── POST /auth/signup ──────────>│                              │                  │
   │   (email, password, role_hint) │                              │                  │
   │                                │── users INSERT (pending) ───>│                  │──> D1 저장
   │                                │── 인증 토큰 생성 ────────────>│                  │
   │                                │   (SHA-256, 유효기간 24h)     │                  │
   │                                │── VERIFY_EMAIL 발송 ─────────>│                  │
   │                                │                              │── 이메일 전송 ──>│
   │                                │                              │                  │── 발송 로그 저장
   │<── 201 Created ───────────────│                              │                  │
   │   "인증 이메일을 확인하세요"      │                              │                  │
   │                                │                              │                  │
   │── (이메일 링크 클릭) ──────────>│                              │                  │
   │   GET /auth/verify-email?token │                              │                  │
   │                                │── 토큰 검증 (24h 이내?) ──────│                  │
   │                                │── users.status = 'active' ──>│                  │──> D1 업데이트
   │<── 200 OK (계정 활성화 완료) ──│                              │                  │
```

### 핵심 규칙
- 미인증 상태에서는 로그인 **불가** (안내 메시지 + 재발송 버튼 제공)
- 인증 토큰 유효기간: **24시간**
- 발송 실패 시 **Cloudflare Queues**로 최대 3회 재시도
- 모든 발송 로그는 **D1**에 저장 (수신자, 유형, 발송 시각, 상태)

## 2. 로그인 플로우 (Login)

```
[사용자]                        [API Server]                   [D1/KV]
   │                                │                              │
   │── POST /auth/login ──────────>│                              │
   │   (email, password)            │                              │
   │                                │── 이메일 존재 확인 ──────────>│
   │                                │── 이메일 인증 완료 확인 ──────│
   │                                │   (status != 'active' → 403) │
   │                                │── 비밀번호 해시 검증 ─────────│
   │                                │                              │
   │                                │── [HQ-Admin인 경우] ─────────│
   │                                │   2FA 필요 → 200 + mfa_required
   │                                │                              │
   │                                │── JWT 발급 ─────────────────>│── KV 저장 (Refresh Token)
   │                                │   Access Token (단기, 15분)  │
   │                                │   Refresh Token (장기, 7일)  │
   │<── 200 OK (tokens) ──────────│                              │
```

### 상태별 로그인 처리
| 사용자 상태 | 처리 |
|-------------|------|
| `pending_verification` | 403 + "이메일 인증을 완료해주세요" + 재발송 링크 |
| `active` | 정상 로그인 |
| `suspended` | 403 + "계정이 일시 정지되었습니다" |
| `blocked` | 403 + "계정이 차단되었습니다" |

## 3. 비밀번호 재설정 플로우

```
[사용자]                        [API Server]                   [NCP Mailer]
   │                                │                              │
   │── POST /auth/forgot-password ─>│                              │
   │   (email)                      │                              │
   │                                │── 재설정 토큰 생성 (24h) ────│
   │                                │── RESET_PASSWORD 이메일 ────>│
   │<── 200 OK ────────────────────│                              │
   │                                │                              │
   │── POST /auth/reset-password ──>│                              │
   │   (token, new_password)        │                              │
   │                                │── 토큰 검증 ────────────────│
   │                                │── 비밀번호 해시 업데이트 ────│
   │                                │── 기존 세션 전체 무효화 ─────│
   │<── 200 OK ────────────────────│                              │
```

## 4. HQ-Admin 2FA 플로우 (TOTP)

```
[HQ-Admin]                     [API Server]
   │                                │
   │── POST /auth/login ──────────>│
   │   (email, password)            │
   │<── 200 { mfa_required: true } │
   │                                │
   │── POST /auth/verify-2fa ─────>│
   │   (totp_code)                  │
   │                                │── TOTP 코드 검증
   │                                │── JWT 발급 (2fa_verified: true)
   │<── 200 OK (tokens) ──────────│
```

### 2FA 설정 플로우
1. HQ-Admin이 설정 화면에서 2FA 활성화 요청
2. 서버에서 TOTP secret 생성 → QR 코드 반환
3. 사용자가 인증 앱(Google Authenticator 등)으로 스캔
4. 확인 코드 입력 → 활성화 완료
5. 백업 코드 10개 생성 → 1회 표시

## 5. OTP 재인증 플로우 (리뷰어 민감 데이터)

```
[RV-Ops]                       [API Server]                   [감사 로그]
   │                                │                              │
   │── GET /hq/reviewers/{id} ────>│                              │
   │   (민감 정보 포함 요청)          │                              │
   │                                │── OTP 필요 판단 ─────────────│
   │<── 403 { otp_required: true } │                              │
   │                                │                              │
   │── POST /auth/verify-otp ─────>│                              │
   │   (otp_code)                   │                              │
   │                                │── OTP 검증 ─────────────────│
   │                                │── 임시 토큰 발급 (5분) ──────│
   │<── 200 { sensitive_token } ───│                              │
   │                                │                              │
   │── GET /hq/reviewers/{id} ────>│                              │
   │   + sensitive_token             │                              │
   │                                │── 토큰 검증 + 복호화 ────────│
   │                                │── 감사 로그 기록 ───────────>│── INSERT audit_log
   │<── 200 (실명/계좌/세금 정보) ──│                              │
```

### 핵심 규칙
- **승인된 RV-Ops만** 민감 데이터 접근 가능
- **모든 조회**는 감사 로그에 기록 (누가, 언제, 어떤 리뷰어의 어떤 정보를)
- 임시 토큰 유효기간: **5분**

## 6. 사용자 상태 머신

```
                  ┌──────────────┐
                  │   invited    │  ← HQ가 매체/총판 관리자 초대
                  └──────┬───────┘
                         │ 초대 수락 + 가입
                         ▼
              ┌─────────────────────┐
              │ pending_verification │  ← 이메일 미인증
              └──────────┬──────────┘
                         │ 이메일 인증 완료
                         ▼
                  ┌──────────────┐
           ┌─────│    active     │←────── 재활성화 (HQ)
           │     └──────┬───────┘
           │            │ 정책 위반 / 수동 정지
           │            ▼
           │     ┌──────────────┐
           ├─────│  suspended   │  ← 일시 정지 (복구 가능)
           │     └──────┬───────┘
           │            │ 재발 / 중대 위반
           │            ▼
           │     ┌──────────────┐
           └────>│   blocked    │  ← 영구 차단
                 └──────────────┘
```

### 상태 전이 규칙

| 현재 상태 | 다음 상태 | 트리거 | 권한 |
|-----------|-----------|--------|------|
| `invited` | `pending_verification` | 초대 수락 + 가입 | 시스템 |
| `pending_verification` | `active` | 이메일 인증 완료 | 시스템 |
| `active` | `suspended` | 정책 위반 / 수동 정지 | HQ-Admin, HQ-Ops |
| `active` | `blocked` | 중대 위반 (즉시) | HQ-Admin |
| `suspended` | `active` | 재활성화 | HQ-Admin |
| `suspended` | `blocked` | 재발 / 추가 위반 | HQ-Admin |

## 7. JWT 토큰 구조

### Access Token Payload
```json
{
  "sub": "user_id",
  "role": "HQ-Admin",
  "distributor_id": null,
  "media_id": null,
  "permissions": ["charge.payment_confirm", "charge.invoice_issue", "charge.approve"],
  "2fa_verified": true,
  "iat": 1712880000,
  "exp": 1712880900
}
```

### 역할별 Token Claim 차이

| 역할 | `distributor_id` | `media_id` | `permissions` |
|------|-------------------|------------|---------------|
| HQ-Admin | null | null | 전체 |
| DS-Admin | 본인 총판 ID | null | 총판 범위 |
| CL | 소속 총판 ID | null | 클라이언트 범위 |
| EU | null | null | 참여자 범위 |
| MD-User | null | 본인 매체 ID | 매체 범위 |
| RV | null | null | 리뷰어 범위 |
| Finance-Ops | null | null | charge.* 권한 |

## 8. 충전 관련 세분화 권한 (Finance-Ops)

| 권한 코드 | 설명 | 기본 프로파일 |
|-----------|------|---------------|
| `charge.payment_confirm` | 입금 확인 체크 | Finance-Ops |
| `charge.invoice_issue` | 계산서 발행 체크 | Finance-Ops |
| `charge.approve` | 충전 최종 승인 | Finance-Ops |

- 기본: Finance-Ops에 3개 모두 부여
- 운영 규모 확대 시: 재무팀/회계팀/재무팀장 3인으로 분리 운영 가능
