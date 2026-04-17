# Auth 도메인 — 데이터 구조

> **최종 업데이트**: 2026-04-12

## 1. DB 스키마

### 1.1 `users` (전체 사용자)

```sql
CREATE TABLE users (
    user_id               INTEGER PRIMARY KEY AUTOINCREMENT,
    email                 TEXT NOT NULL UNIQUE,
    password_hash         TEXT NOT NULL,
    role                  TEXT NOT NULL,          -- HQ-Admin, DS-Admin, CL, EU, HQ-Ops, MD-User, RV, RV-Ops, Finance-Ops, MP
    distributor_id        INTEGER NULL,           -- DS-Admin, CL인 경우 소속 총판
    media_id              INTEGER NULL,           -- MD-User인 경우 소속 매체
    status                TEXT NOT NULL DEFAULT 'pending_verification',
                                                  -- invited, pending_verification, active, suspended, blocked
    email_verified_at     TEXT NULL,              -- ISO 8601
    phone_hash            TEXT NULL,              -- SHA-256
    signup_adid           TEXT NULL,              -- SHA-256
    risk_score            REAL DEFAULT 0,
    totp_secret           TEXT NULL,              -- HQ-Admin 2FA용 (암호화 저장)
    totp_enabled          INTEGER DEFAULT 0,
    permissions_json      TEXT NULL,              -- 세분화 권한 (Finance-Ops 등)
    last_login_at         TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_distributor ON users(distributor_id);
CREATE INDEX idx_users_status ON users(status);
```

### 1.2 `email_verification_tokens` (이메일 인증 토큰)

```sql
CREATE TABLE email_verification_tokens (
    token_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL,
    token_hash            TEXT NOT NULL UNIQUE,   -- SHA-256
    type                  TEXT NOT NULL,           -- VERIFY_EMAIL, RESET_PASSWORD
    expires_at            TEXT NOT NULL,           -- 24시간 후
    used_at               TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_evt_token ON email_verification_tokens(token_hash);
CREATE INDEX idx_evt_user ON email_verification_tokens(user_id);
```

### 1.3 `email_send_logs` (이메일 발송 로그)

```sql
CREATE TABLE email_send_logs (
    log_id                INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient_email       TEXT NOT NULL,
    email_type            TEXT NOT NULL,           -- VERIFY_EMAIL, RESET_PASSWORD, CHARGE_NOTIFICATION, ...
    template_id           TEXT NULL,
    distributor_id        INTEGER NULL,           -- 총판별 템플릿 적용 시
    status                TEXT NOT NULL DEFAULT 'pending',
                                                  -- pending, sent, failed, bounced
    retry_count           INTEGER DEFAULT 0,
    ncp_message_id        TEXT NULL,              -- NCP 응답 메시지 ID
    error_message         TEXT NULL,
    sent_at               TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_esl_type ON email_send_logs(email_type);
CREATE INDEX idx_esl_status ON email_send_logs(status);
CREATE INDEX idx_esl_created ON email_send_logs(created_at);
```

### 1.4 `refresh_tokens` (Refresh Token 관리)

```sql
CREATE TABLE refresh_tokens (
    token_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL,
    token_hash            TEXT NOT NULL UNIQUE,
    device_info           TEXT NULL,
    ip_address            TEXT NULL,
    expires_at            TEXT NOT NULL,
    revoked_at            TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_rt_user ON refresh_tokens(user_id);
CREATE INDEX idx_rt_token ON refresh_tokens(token_hash);
```

### 1.5 `audit_logs` (감사 로그 — 민감 데이터 접근)

```sql
CREATE TABLE audit_logs (
    audit_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id         INTEGER NOT NULL,
    action                TEXT NOT NULL,           -- VIEW_SENSITIVE, APPROVE_REVIEWER, ...
    target_type           TEXT NOT NULL,           -- reviewer, user, charge_request
    target_id             INTEGER NOT NULL,
    detail_json           TEXT NULL,              -- 조회한 필드 목록 등
    ip_address            TEXT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_al_actor ON audit_logs(actor_user_id);
CREATE INDEX idx_al_target ON audit_logs(target_type, target_id);
CREATE INDEX idx_al_created ON audit_logs(created_at);
```

## 2. API 엔드포인트

### 2.1 웹 랜딩 API (참여자 — `/v1/app/auth`)

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `POST` | `/v1/app/auth/signup` | 이메일 회원가입 (인증 이메일 발송) | 불필요 |
| `POST` | `/v1/app/auth/verify-email` | 이메일 인증 토큰 확인 → 계정 활성화 | 불필요 |
| `POST` | `/v1/app/auth/login` | 로그인 (인증 완료 계정만) | 불필요 |
| `POST` | `/v1/app/auth/forgot-password` | 비밀번호 재설정 이메일 발송 | 불필요 |
| `POST` | `/v1/app/auth/reset-password` | 새 비밀번호 설정 (토큰 검증) | 불필요 |
| `POST` | `/v1/app/auth/refresh` | Access Token 갱신 | Refresh Token |
| `POST` | `/v1/app/auth/logout` | 로그아웃 (Refresh Token 무효화) | JWT |

### 2.2 HQ 인증 API (`/v1/hq/auth`)

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `POST` | `/v1/hq/auth/login` | HQ 관리자 로그인 (2FA 포함) | 불필요 |
| `POST` | `/v1/hq/auth/verify-2fa` | TOTP 코드 검증 | 임시 Token |
| `POST` | `/v1/hq/auth/setup-2fa` | 2FA 활성화 (QR 코드 반환) | JWT (HQ-Admin) |
| `POST` | `/v1/hq/auth/verify-otp` | OTP 재인증 (민감 데이터 접근) | JWT (RV-Ops) |

### 2.3 공통 인증 API

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `POST` | `/v1/auth/resend-verification` | 인증 이메일 재발송 | 불필요 (email 파라미터) |
| `GET` | `/v1/auth/me` | 현재 사용자 정보 | JWT |
| `PATCH` | `/v1/auth/me/password` | 비밀번호 변경 (현재 비밀번호 필요) | JWT |

## 3. 이메일 유형 및 템플릿

| 유형 코드 | 트리거 | 변수 | 재시도 |
|-----------|--------|------|--------|
| `VERIFY_EMAIL` | 회원가입 | `{verification_link}`, `{user_name}` | 3회 |
| `RESET_PASSWORD` | 비밀번호 찾기 | `{reset_link}`, `{user_name}` | 3회 |
| `CHARGE_NOTIFICATION` | 충전 상태 변경 | `{charge_id}`, `{status}`, `{amount}` | 3회 |
| `ORDER_NOTIFICATION` | 주문 상태 변경 | `{order_id}`, `{status}` | 3회 |
| `SETTLEMENT_REPORT` | 월별 정산 확정 | `{period}`, `{amount}` | 3회 |
| `REVIEWER_STATUS` | 리뷰어 승인/반려 | `{reviewer_name}`, `{status}`, `{reason}` | 3회 |

### 총판별 템플릿 치환 (P1)
- 로고 URL, 브랜드명, 브랜드 컬러를 총판 테마에서 가져와 이메일에 주입
- 기본 템플릿 + 총판 오버라이드 구조

## 4. 비즈니스 규칙 및 제약 조건

### 보안
- 비밀번호: bcrypt (cost 12) 또는 argon2id
- 인증 토큰: crypto.randomBytes(32) → SHA-256 해시 저장
- JWT 서명: RS256 (Cloudflare Workers 환경) 또는 HS256
- Access Token 만료: **15분**
- Refresh Token 만료: **7일**
- 인증 링크 만료: **24시간**
- OTP 임시 토큰 만료: **5분**

### 제한
- 로그인 실패 연속 5회 → 계정 잠금 (15분)
- 이메일 인증 재발송: 1분 간격 제한
- 비밀번호 재설정: 1시간 내 최대 3회

### 멀티 테넌트
- 모든 API 요청에 JWT의 `distributor_id` / `media_id` 자동 주입
- 쿼리 스코프 강제 (다른 총판/매체 데이터 접근 불가)
- HQ-Admin / HQ-Ops만 전체 데이터 접근 가능
