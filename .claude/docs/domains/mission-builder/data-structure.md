# Mission Builder 데이터 구조

> **최종 업데이트**: 2026-04-16

## 구현 상태 (Phase 1 — Slot 기반 축소판)

아래 "블록 조합형" 설계(17+ Block Types)는 **Phase 2 고급 모드로 이연**되었다.
Phase 1에서는 **Slot 기반**으로 축소 구현되어 있다 (migration `0029_mission_pages.sql`).

### 3층 분리

| 레이어 | 테이블 | 역할 |
|--------|--------|------|
| 콘텐츠 | `mission_pages.slots_json` | 슬롯별 사용자 입력 값 |
| 구조 | `mission_page_templates.slot_schema_json` | 슬롯 정의(키/타입/필수) |
| 디자인 | `mission_page_themes.config_json` + `mission_pages.theme_override_json` | 색/폰트/레이아웃 |

### 구현된 테이블

- **`mission_page_templates`** — code UNIQUE, mission_type(QUIZ|CAPTURE_VERIFY), slot_schema_json, supported_themes_json, is_system, sort_order
- **`mission_page_themes`** — code UNIQUE, supported_mission_types_json, config_json, thumbnail_url
- **`mission_pages`** — product_id(FK 선택), template_code, theme_code, mission_type, title, slots_json, theme_override_json, status(draft|published|archived), current_version, published_at, created_by/updated_by
- **`mission_page_versions`** — (page_id, version_no) UNIQUE, 발행 시점 스냅샷(template_code/theme_code/title/slots/theme_override), published_by, published_at

### 구현된 API (`/api/v1/hq/mission-pages/`)

| Method | Path | 설명 |
|--------|------|------|
| GET | `/` | 목록 (missionType/status/productId/search 필터) |
| POST | `/` | 페이지 생성 (templateCode + themeCode 검증) |
| GET | `/:id` | 상세 (template, theme 포함) |
| PATCH | `/:id` | 수정 (slots/theme/title/productId) |
| DELETE | `/:id` | 삭제 |
| POST | `/:id/publish` | 발행 (버전 스냅샷 + current_version++) |
| GET | `/templates` | 템플릿 카탈로그 |
| GET | `/themes` | 테마 카탈로그 |

Rollback / version list API는 Service(`MissionPageService.rollback`, `listVersions`)에만 있고 라우트는 미노출.

### 구현된 UI

- `/mission-pages` 목록
- `/mission-pages/new`, `/mission-pages/[id]` — `MissionPageEditor`(슬롯 편집) + `MissionPageRenderer`(슬롯+테마 합성)

### 시드

`seed-mission-pages.sql` — QUIZ / CAPTURE_VERIFY 미션 타입별 템플릿·테마 기본값.

---

## (Phase 2 고급 모드 계획) 블록 조합형 설계

> **주의**: 아래 스키마는 이후 고급 모드로 도입될 계획이며, 현재 DB에는 존재하지 않는다.

## DB 스키마

### mission_pages

미션 페이지 메타데이터.

```sql
CREATE TABLE mission_pages (
  id                  TEXT PRIMARY KEY,     -- ULID
  product_id          TEXT NOT NULL,        -- FK to products
  title               TEXT NOT NULL,
  description         TEXT,
  template_type       TEXT,                 -- NAVER_PLACE_QUIZ | SHOP_SEARCH | etc.
  status              TEXT NOT NULL DEFAULT 'draft',
  -- draft | published | archived
  current_version     INTEGER NOT NULL DEFAULT 0,
  published_version   INTEGER,              -- version number currently live
  published_at        TEXT,
  block_count         INTEGER NOT NULL DEFAULT 0,
  created_by          TEXT NOT NULL,
  updated_by          TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### mission_page_versions

페이지 버전 스냅샷 (블록 트리 JSON).

```sql
CREATE TABLE mission_page_versions (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL REFERENCES mission_pages(id),
  version_number      INTEGER NOT NULL,
  block_tree          TEXT NOT NULL,        -- JSON: full block tree snapshot
  logic_bindings      TEXT NOT NULL,        -- JSON: block-logic binding snapshot
  change_summary      TEXT,                 -- version change description
  is_published        INTEGER NOT NULL DEFAULT 0,
  published_at        TEXT,
  created_by          TEXT NOT NULL,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(page_id, version_number)
);
```

### mission_page_blocks

페이지별 블록 구성 (현재 작업 버전).

```sql
CREATE TABLE mission_page_blocks (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL REFERENCES mission_pages(id),
  block_type          TEXT NOT NULL,
  -- IMAGE | TEXT | QUIZ_INPUT | KEYWORD_HINT | EXTERNAL_BUTTON
  -- | CAPTURE_UPLOAD | CHECKLIST | DIVIDER | SPACER | STEP_CARD
  -- | INSTRUCTION_LIST | BRAND_NAME_DISPLAY | COPY_BUTTON
  -- | DEEP_LINK_BUTTON | WARNING_NOTICE | CAPTURE_UPLOAD_WITH_SUBMIT
  -- | VIDEO | COUNTDOWN
  sort_order          INTEGER NOT NULL,
  config              TEXT NOT NULL DEFAULT '{}',
  -- JSON: block-type specific configuration
  -- IMAGE: { "src": "r2_key", "alt": "...", "width": 360 }
  -- TEXT: { "content": "...", "style": "body|heading|caption" }
  -- QUIZ_INPUT: { "placeholder": "...", "answer": "...", "case_sensitive": false }
  -- EXTERNAL_BUTTON: { "label": "...", "url": "...", "target": "_blank" }
  -- CAPTURE_UPLOAD: { "instruction": "...", "max_size_mb": 10 }
  -- STEP_CARD: { "step_number": 1, "title": "...", "description": "...", "icon": "..." }
  -- COPY_BUTTON: { "text": "...", "label": "복사하기" }
  -- DEEP_LINK_BUTTON: { "label": "...", "scheme": "...", "fallback_url": "..." }
  -- COUNTDOWN: { "duration_seconds": 30 }

  logic_ids           TEXT DEFAULT '[]',    -- JSON array of participation_logic IDs
  verification_template_id TEXT,            -- FK to verification_templates (optional)
  is_required         INTEGER NOT NULL DEFAULT 1,
  is_visible          INTEGER NOT NULL DEFAULT 1,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### mission_verifications

이미지 검증 결과.

```sql
CREATE TABLE mission_verifications (
  id                      TEXT PRIMARY KEY,
  page_id                 TEXT NOT NULL REFERENCES mission_pages(id),
  block_id                TEXT NOT NULL REFERENCES mission_page_blocks(id),
  participation_log_id    TEXT,              -- FK to participation_logs
  user_identifier         TEXT NOT NULL,     -- fingerprint or user ID
  template_id             TEXT NOT NULL REFERENCES verification_templates(id),
  uploaded_image_key      TEXT NOT NULL,     -- R2 key
  verification_type       TEXT NOT NULL,     -- template_match | orb_match | sift_match | region_check
  result                  TEXT NOT NULL,     -- pass | fail | error
  confidence_score        REAL,              -- 0.0 ~ 1.0
  detail                  TEXT,              -- JSON: { matched_points: 42, threshold: 30, ... }
  rocky_request_id        TEXT,              -- Rocky server tracking ID
  processing_ms           INTEGER,           -- verification processing time
  attempt_number          INTEGER NOT NULL DEFAULT 1,
  created_at              TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### verification_templates

검증 템플릿 (기대 이미지, 설정).

```sql
CREATE TABLE verification_templates (
  id                  TEXT PRIMARY KEY,
  name                TEXT NOT NULL,
  description         TEXT,
  verification_type   TEXT NOT NULL,        -- template_match | orb_match | sift_match | region_check
  template_image_key  TEXT NOT NULL,        -- R2 key for expected image
  config              TEXT NOT NULL DEFAULT '{}',
  -- JSON: {
  --   "threshold": 0.7,
  --   "roi": { "x": 0, "y": 0, "w": 360, "h": 640 },
  --   "scale_range": [0.8, 1.2],
  --   "rotation_tolerance": 5,
  --   "min_keypoints": 30
  -- }
  is_active           INTEGER NOT NULL DEFAULT 1,
  created_by          TEXT NOT NULL,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
```

## API 엔드포인트

### HQ Page Builder API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/mission-pages` | 페이지 목록 (필터/검색) |
| POST | `/api/hq/mission-pages` | 페이지 생성 |
| GET | `/api/hq/mission-pages/:id` | 페이지 상세 (블록 트리 포함) |
| PUT | `/api/hq/mission-pages/:id` | 페이지 메타 수정 |
| DELETE | `/api/hq/mission-pages/:id` | 페이지 삭제 (archive) |
| GET | `/api/hq/mission-pages/:id/blocks` | 블록 목록 |
| PUT | `/api/hq/mission-pages/:id/blocks` | 블록 일괄 업데이트 (전체 트리) |
| POST | `/api/hq/mission-pages/:id/blocks` | 블록 추가 |
| PUT | `/api/hq/mission-pages/:id/blocks/:blockId` | 블록 개별 수정 |
| DELETE | `/api/hq/mission-pages/:id/blocks/:blockId` | 블록 삭제 |
| POST | `/api/hq/mission-pages/:id/publish` | 페이지 퍼블리시 |
| GET | `/api/hq/mission-pages/:id/versions` | 버전 목록 |
| GET | `/api/hq/mission-pages/:id/versions/:versionId` | 특정 버전 조회 |
| POST | `/api/hq/mission-pages/:id/rollback/:versionId` | 버전 롤백 |
| GET | `/api/hq/mission-pages/:id/preview` | 프리뷰 (draft 렌더링) |
| POST | `/api/hq/mission-pages/from-template` | 템플릿 기반 페이지 생성 |
| GET | `/api/hq/verification-templates` | 검증 템플릿 목록 |
| POST | `/api/hq/verification-templates` | 검증 템플릿 생성 |
| PUT | `/api/hq/verification-templates/:id` | 검증 템플릿 수정 |
| DELETE | `/api/hq/verification-templates/:id` | 검증 템플릿 삭제 |
| GET | `/api/hq/mission-verifications` | 검증 결과 목록 |

### App/Web Page API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/app/mission-pages/:id` | 페이지 스냅샷 조회 (KV 캐시) |
| POST | `/api/app/mission-pages/:id/upload` | 캡처 이미지 업로드 |
| GET | `/api/app/mission-pages/:id/verification/:verificationId` | 검증 결과 조회 |
| POST | `/api/app/mission-pages/:id/verify` | 이미지 검증 요청 |

## 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| `MAX_BLOCKS_PER_PAGE` | 페이지당 최대 블록 수: 30 |
| `MAX_IMAGE_SIZE` | 업로드 이미지 최대 크기: 10MB |
| `CACHE_TTL` | KV 캐시 TTL: 24시간 (퍼블리시 시 즉시 갱신) |
| `MAX_VERIFICATION_ATTEMPTS` | 이미지 검증 최대 시도 횟수: 5회 |
| `VERSION_RETENTION` | 버전 보관 수: 최근 50개 |
| `PUBLISH_REQUIRES_BLOCKS` | 퍼블리시 시 최소 1개 블록 필수 |
| `BLOCK_ORDER_SEQUENTIAL` | 블록 sort_order는 1부터 연속 |

## Block Type Config 스키마

### IMAGE

```json
{
  "src": "string (R2 key)",
  "alt": "string",
  "width": "number (px)",
  "height": "number (px, optional)",
  "link_url": "string (optional)"
}
```

### QUIZ_INPUT

```json
{
  "placeholder": "string",
  "answer": "string",
  "case_sensitive": "boolean (default: false)",
  "max_attempts": "number (default: 3)",
  "hint_after_fail": "string (optional)"
}
```

### EXTERNAL_BUTTON

```json
{
  "label": "string",
  "url": "string",
  "target": "_blank | _self",
  "style": "primary | secondary | outline",
  "track_click": "boolean (default: true)"
}
```

### CAPTURE_UPLOAD_WITH_SUBMIT

```json
{
  "instruction": "string",
  "max_size_mb": "number (default: 10)",
  "accepted_formats": ["jpg", "png", "webp"],
  "verification_template_id": "string",
  "auto_submit": "boolean (default: false)"
}
```

### COUNTDOWN

```json
{
  "duration_seconds": "number",
  "label": "string (optional)",
  "on_complete": "enable_next | auto_submit | show_message",
  "message_on_complete": "string (optional)"
}
```

## Notification 이벤트

| Event | 수신자 | 설명 |
|-------|--------|------|
| `PAGE_PUBLISHED` | HQ Ops | 페이지 퍼블리시 완료 |
| `VERIFICATION_FAILED` | 참여자 | 이미지 검증 실패 |
| `VERIFICATION_ERROR` | HQ Ops | Rocky 서버 오류 |
