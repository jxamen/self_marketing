# Reviewer 데이터 구조

> **최종 업데이트**: 2026-04-12

## DB 스키마

### reviewers

리뷰어 기본 정보 (KYC 포함).

```sql
CREATE TABLE reviewers (
  id              TEXT PRIMARY KEY,      -- ULID
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  name_enc        TEXT NOT NULL,         -- AES-GCM encrypted real name
  phone_hash      TEXT NOT NULL,         -- SHA-256 hash
  bank_code       TEXT NOT NULL,
  account_enc     TEXT NOT NULL,         -- AES-GCM encrypted account number
  ssn_hash        TEXT,                  -- SHA-256 hash (주민등록번호), 세금 처리용
  status          TEXT NOT NULL DEFAULT 'pending_review',
  -- pending_review | active | suspended | withdrawn
  tier            TEXT NOT NULL DEFAULT 'new',
  -- new | normal | excellent | vip
  blog_count      INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  avg_rating      REAL DEFAULT 0,
  profile_image   TEXT,                  -- R2 key
  rejection_reason TEXT,
  suspended_reason TEXT,
  last_login_at   TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_blogs

리뷰어 등록 블로그 목록.

```sql
CREATE TABLE reviewer_blogs (
  id            TEXT PRIMARY KEY,
  reviewer_id   TEXT NOT NULL REFERENCES reviewers(id),
  platform      TEXT NOT NULL,           -- naver | tistory | etc
  blog_url      TEXT NOT NULL,
  blog_id       TEXT,                    -- platform-specific ID
  visitor_avg   INTEGER DEFAULT 0,       -- daily average visitors
  post_count    INTEGER DEFAULT 0,
  is_primary    INTEGER NOT NULL DEFAULT 0,
  verified_at   TEXT,
  status        TEXT NOT NULL DEFAULT 'pending',
  -- pending | verified | rejected | deleted
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(reviewer_id, blog_url)
);
```

### reviewer_tiers

Tier 변경 이력.

```sql
CREATE TABLE reviewer_tiers (
  id            TEXT PRIMARY KEY,
  reviewer_id   TEXT NOT NULL REFERENCES reviewers(id),
  from_tier     TEXT NOT NULL,
  to_tier       TEXT NOT NULL,
  reason        TEXT NOT NULL,           -- auto_promotion | manual | demotion
  changed_by    TEXT,                    -- user_id (HQ) or 'system'
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_applications

주문 신청 내역.

```sql
CREATE TABLE reviewer_applications (
  id            TEXT PRIMARY KEY,
  reviewer_id   TEXT NOT NULL REFERENCES reviewers(id),
  order_id      TEXT NOT NULL,
  blog_id       TEXT NOT NULL REFERENCES reviewer_blogs(id),
  status        TEXT NOT NULL DEFAULT 'applied',
  -- applied | approved | rejected | canceled
  applied_at    TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at    TEXT,
  decided_by    TEXT,                    -- user_id or 'system'
  rejection_reason TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_assignments

배정 내역 (주문-리뷰어 매핑).

```sql
CREATE TABLE reviewer_assignments (
  id            TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES reviewer_applications(id),
  reviewer_id   TEXT NOT NULL REFERENCES reviewers(id),
  order_id      TEXT NOT NULL,
  blog_id       TEXT NOT NULL REFERENCES reviewer_blogs(id),
  status        TEXT NOT NULL DEFAULT 'assigned',
  -- assigned | submitted | completed | canceled | expired
  assigned_at   TEXT NOT NULL DEFAULT (datetime('now')),
  deadline_at   TEXT NOT NULL,           -- submission deadline
  submitted_at  TEXT,
  completed_at  TEXT,
  reward_amount INTEGER NOT NULL,        -- points to be rewarded
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_submissions

포스팅 제출 내역.

```sql
CREATE TABLE reviewer_submissions (
  id              TEXT PRIMARY KEY,
  assignment_id   TEXT NOT NULL REFERENCES reviewer_assignments(id),
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  post_url        TEXT NOT NULL,
  screenshot_key  TEXT,                  -- R2 key
  screenshot_url  TEXT,                  -- signed URL (temporary)
  char_count      INTEGER,
  photo_count     INTEGER,
  keyword_found   INTEGER,               -- 0 or 1
  attempt_number  INTEGER NOT NULL DEFAULT 1,
  status          TEXT NOT NULL DEFAULT 'submitted',
  -- submitted | auto_checking | auto_passed | auto_failed
  -- | manual_reviewing | approved | rejected | revision_requested
  submitted_at    TEXT NOT NULL DEFAULT (datetime('now')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_reviews

검수 결과 (auto/manual).

```sql
CREATE TABLE reviewer_reviews (
  id              TEXT PRIMARY KEY,
  submission_id   TEXT NOT NULL REFERENCES reviewer_submissions(id),
  review_type     TEXT NOT NULL,         -- auto | manual
  reviewer_id     TEXT,                  -- HQ reviewer user_id (manual only)
  result          TEXT NOT NULL,         -- approved | rejected | revision_requested
  auto_checks     TEXT,                  -- JSON: {keyword: true, chars: 520, photos: 3}
  manual_comment  TEXT,
  rating          INTEGER,               -- 1-5 (manual only)
  reviewed_at     TEXT NOT NULL DEFAULT (datetime('now')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_points

Point Ledger (append-only).

```sql
CREATE TABLE reviewer_points (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  type            TEXT NOT NULL,
  -- CREDIT | BONUS | WITHDRAWAL | RECLAIM | PENALTY | ADJUSTMENT
  amount          INTEGER NOT NULL,       -- positive: credit, negative: debit
  balance_after   INTEGER NOT NULL,       -- running balance snapshot
  reference_type  TEXT,                   -- assignment | withdrawal | health_check | fraud_event
  reference_id    TEXT,                   -- FK to reference entity
  description     TEXT,
  created_by      TEXT,                   -- user_id or 'system'
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
-- NOTE: UPDATE/DELETE forbidden on this table (append-only)
```

### reviewer_balances

잔액 캐시 (Ledger 합산 스냅샷).

```sql
CREATE TABLE reviewer_balances (
  reviewer_id     TEXT PRIMARY KEY REFERENCES reviewers(id),
  available       INTEGER NOT NULL DEFAULT 0,
  pending_withdrawal INTEGER NOT NULL DEFAULT 0,
  total_earned    INTEGER NOT NULL DEFAULT 0,
  total_withdrawn INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### withdrawals

출금 요청 및 처리 내역.

```sql
CREATE TABLE withdrawals (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  amount          INTEGER NOT NULL,       -- requested amount (min 5000)
  tax_amount      INTEGER NOT NULL,       -- 3.3% withholding
  net_amount      INTEGER NOT NULL,       -- amount - tax_amount
  bank_code       TEXT NOT NULL,
  account_enc     TEXT NOT NULL,          -- AES-GCM encrypted
  status          TEXT NOT NULL DEFAULT 'pending',
  -- pending | approved | rejected | processing | completed | transfer_failed
  batch_id        TEXT,                   -- weekly batch identifier
  approved_by     TEXT,                   -- RV-Ops user_id
  approved_at     TEXT,
  transferred_at  TEXT,
  failure_reason  TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_tax_records

원천징수 세금 기록.

```sql
CREATE TABLE reviewer_tax_records (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  withdrawal_id   TEXT NOT NULL REFERENCES withdrawals(id),
  year            INTEGER NOT NULL,
  month           INTEGER NOT NULL,
  gross_amount    INTEGER NOT NULL,
  income_tax      INTEGER NOT NULL,       -- 3%
  local_tax       INTEGER NOT NULL,       -- 0.3%
  total_tax       INTEGER NOT NULL,       -- 3.3%
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_sessions

리뷰어 세션 관리.

```sql
CREATE TABLE reviewer_sessions (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  token_hash      TEXT NOT NULL UNIQUE,
  device_info     TEXT,                   -- JSON: {os, browser, ip}
  ip_address      TEXT,
  expires_at      TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_notifications

리뷰어 알림.

```sql
CREATE TABLE reviewer_notifications (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  type            TEXT NOT NULL,
  -- ASSIGNMENT_NEW | REVIEW_RESULT | WITHDRAWAL_STATUS | TIER_CHANGE | SYSTEM
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  data            TEXT,                   -- JSON payload
  is_read         INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_messages

리뷰어-HQ 간 메시지.

```sql
CREATE TABLE reviewer_messages (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  sender_type     TEXT NOT NULL,          -- reviewer | hq
  sender_id       TEXT NOT NULL,
  assignment_id   TEXT,                   -- optional context
  content         TEXT NOT NULL,
  is_read         INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### posting_health_checks

포스팅 유지 크롤링 결과.

```sql
CREATE TABLE posting_health_checks (
  id              TEXT PRIMARY KEY,
  submission_id   TEXT NOT NULL REFERENCES reviewer_submissions(id),
  post_url        TEXT NOT NULL,
  check_number    INTEGER NOT NULL,       -- sequential check count
  status          TEXT NOT NULL,           -- healthy | deleted | private | modified | error
  http_status     INTEGER,
  detail          TEXT,                   -- JSON: crawl result details
  reclaimed       INTEGER NOT NULL DEFAULT 0,  -- 1 if point reclaimed
  checked_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### reviewer_fraud_events

부정행위 감지 이벤트.

```sql
CREATE TABLE reviewer_fraud_events (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  fraud_code      TEXT NOT NULL,
  -- DUP_BLOG | DUP_IP | DUP_DEVICE | CONTENT_COPY | FAKE_SCREENSHOT | DELETED_EARLY
  severity        TEXT NOT NULL,           -- low | medium | high | critical
  detail          TEXT NOT NULL,           -- JSON: evidence details
  action_taken    TEXT,                    -- warning | suspend | point_reclaim | none
  resolved        INTEGER NOT NULL DEFAULT 0,
  resolved_by     TEXT,
  resolved_at     TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### experience_applications

체험단 신청 내역.

```sql
CREATE TABLE experience_applications (
  id              TEXT PRIMARY KEY,
  reviewer_id     TEXT NOT NULL REFERENCES reviewers(id),
  order_id        TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'applied',
  -- applied | assigned | purchased | order_submitted | shipping
  -- | received | review_submitted | review_verified | rewarded | canceled
  order_number    TEXT,                   -- shopping mall order number
  purchase_amount INTEGER,
  shipping_status TEXT,
  received_at     TEXT,
  reward_amount   INTEGER,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### order_mission_slots

주문별 리뷰어 슬롯 관리.

```sql
CREATE TABLE order_mission_slots (
  id              TEXT PRIMARY KEY,
  order_id        TEXT NOT NULL,
  total_slots     INTEGER NOT NULL,
  assigned_slots  INTEGER NOT NULL DEFAULT 0,
  completed_slots INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'open',
  -- open | full | completed | closed
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(order_id)
);
```

## API 엔드포인트

### Reviewer Portal API (리뷰어 전용)

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/reviewer/auth/register` | 리뷰어 가입 |
| POST | `/api/reviewer/auth/login` | 리뷰어 로그인 |
| POST | `/api/reviewer/auth/logout` | 로그아웃 |
| GET | `/api/reviewer/profile` | 프로필 조회 |
| PUT | `/api/reviewer/profile` | 프로필 수정 |
| GET | `/api/reviewer/blogs` | 등록 블로그 목록 |
| POST | `/api/reviewer/blogs` | 블로그 등록 |
| DELETE | `/api/reviewer/blogs/:id` | 블로그 삭제 |
| GET | `/api/reviewer/orders` | 공개 주문 목록 |
| POST | `/api/reviewer/orders/:id/apply` | 주문 신청 |
| GET | `/api/reviewer/applications` | 내 신청 목록 |
| GET | `/api/reviewer/assignments` | 내 배정 목록 |
| GET | `/api/reviewer/assignments/:id` | 배정 상세 |
| POST | `/api/reviewer/assignments/:id/submit` | 포스팅 제출 |
| GET | `/api/reviewer/submissions` | 제출 내역 |
| GET | `/api/reviewer/points` | 포인트 내역 (Ledger) |
| GET | `/api/reviewer/balance` | 잔액 조회 |
| POST | `/api/reviewer/withdrawals` | 출금 신청 |
| GET | `/api/reviewer/withdrawals` | 출금 내역 |
| GET | `/api/reviewer/notifications` | 알림 목록 |
| PUT | `/api/reviewer/notifications/:id/read` | 알림 읽음 처리 |
| GET | `/api/reviewer/messages` | 메시지 목록 |
| POST | `/api/reviewer/messages` | 메시지 전송 |

### HQ Reviewer Management API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/reviewers` | 리뷰어 목록 (필터/검색) |
| GET | `/api/hq/reviewers/:id` | 리뷰어 상세 |
| PUT | `/api/hq/reviewers/:id/approve` | 가입 승인 |
| PUT | `/api/hq/reviewers/:id/reject` | 가입 거절 |
| PUT | `/api/hq/reviewers/:id/suspend` | 정지 |
| PUT | `/api/hq/reviewers/:id/tier` | Tier 변경 |
| GET | `/api/hq/reviewer-applications` | 신청 목록 |
| PUT | `/api/hq/reviewer-applications/:id/approve` | 신청 승인 |
| PUT | `/api/hq/reviewer-applications/:id/reject` | 신청 거절 |
| GET | `/api/hq/reviewer-assignments` | 배정 목록 |
| GET | `/api/hq/reviewer-submissions` | 제출 목록 |
| PUT | `/api/hq/reviewer-submissions/:id/review` | 수동 검수 |
| GET | `/api/hq/withdrawals` | 출금 목록 |
| PUT | `/api/hq/withdrawals/:id/approve` | 출금 승인 |
| PUT | `/api/hq/withdrawals/:id/reject` | 출금 거절 |
| POST | `/api/hq/withdrawals/batch` | 출금 배치 실행 |
| GET | `/api/hq/reviewer-fraud-events` | 부정행위 목록 |
| PUT | `/api/hq/reviewer-fraud-events/:id/resolve` | 부정행위 해결 처리 |
| GET | `/api/hq/posting-health` | 포스팅 건강 현황 |
| POST | `/api/hq/reviewer-points/adjust` | 포인트 수동 조정 |

## 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| `MIN_WITHDRAWAL` | 최소 출금 금액: 5,000 KRW |
| `WITHDRAWAL_BATCH_DAY` | 출금 배치: 매주 월요일 |
| `TAX_RATE` | 원천징수율: 3.3% (소득세 3% + 지방세 0.3%) |
| `HEALTH_CHECK_PERIOD` | 포스팅 유지 점검 기간: 30일 |
| `SUBMISSION_DEADLINE` | 배정 후 제출 기한: 주문별 설정 (기본 7일) |
| `MAX_BLOGS_PER_REVIEWER` | 리뷰어당 최대 블로그 등록 수: 5개 |
| `MIN_CHAR_COUNT` | 포스팅 최소 글자 수: 주문별 설정 (기본 500자) |
| `MIN_PHOTO_COUNT` | 포스팅 최소 사진 수: 주문별 설정 (기본 3장) |
| `LEDGER_IMMUTABLE` | Point Ledger는 UPDATE/DELETE 불가 (append-only) |

## Notification 이벤트

| Event | 수신자 | 설명 |
|-------|--------|------|
| `REVIEWER_REGISTERED` | HQ Ops | 신규 리뷰어 가입 |
| `REVIEWER_APPROVED` | Reviewer | 가입 승인 |
| `REVIEWER_REJECTED` | Reviewer | 가입 거절 |
| `ASSIGNMENT_NEW` | Reviewer | 새 배정 |
| `SUBMISSION_APPROVED` | Reviewer | 검수 승인 |
| `SUBMISSION_REJECTED` | Reviewer | 검수 거절 |
| `SUBMISSION_REVISION` | Reviewer | 수정 요청 |
| `WITHDRAWAL_APPROVED` | Reviewer | 출금 승인 |
| `WITHDRAWAL_COMPLETED` | Reviewer | 출금 완료 |
| `WITHDRAWAL_FAILED` | Reviewer + HQ | 이체 실패 |
| `TIER_CHANGED` | Reviewer | Tier 변경 |
| `POSTING_DELETED` | Reviewer + HQ | 포스팅 삭제 감지 |
| `FRAUD_DETECTED` | HQ Ops | 부정행위 감지 |
