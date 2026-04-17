# Ranking 데이터 구조

> **최종 업데이트**: 2026-04-12

## 1. DB 스키마 (D1)

### ranking_targets

추적 대상 정의. 상품/업체 + 키워드 + 플랫폼 조합.

```sql
CREATE TABLE ranking_targets (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  product_id      TEXT,                        -- 연결된 상품 (선택)
  distributor_id  TEXT,                        -- 소속 총판
  name            TEXT NOT NULL,               -- 대상 이름 (예: "강남 맛집 A")
  url             TEXT,                        -- 대상 URL (네이버 플레이스/쇼핑 링크)
  platform        TEXT NOT NULL,               -- NAVER_PLACE | NAVER_SHOPPING
  keyword         TEXT NOT NULL,               -- 검색 키워드
  target_rank     INTEGER,                     -- 목표 순위 (NULL이면 미설정)
  crawl_frequency TEXT NOT NULL DEFAULT 'HOURLY', -- HALF_HOURLY | HOURLY | EVERY_6H | DAILY
  next_crawl_at   TEXT,                        -- 다음 크롤링 예정 시간
  last_crawl_at   TEXT,                        -- 마지막 크롤링 시간
  last_rank       INTEGER,                     -- 최근 순위 (캐시)
  last_rank_change INTEGER DEFAULT 0,          -- 최근 변동 (양수: 상승, 음수: 하락)
  retry_count     INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | PAUSED | ERROR | DEGRADED
  config          TEXT NOT NULL DEFAULT '{}',  -- JSON: 추가 설정 (검색 파라미터 등)
  created_by      TEXT,
  updated_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(distributor_id, platform, keyword, url)
);
CREATE INDEX idx_ranking_targets_crawl ON ranking_targets(status, next_crawl_at);
CREATE INDEX idx_ranking_targets_distributor ON ranking_targets(distributor_id, platform);
CREATE INDEX idx_ranking_targets_product ON ranking_targets(product_id);
```

### ranking_snapshots

순위 스냅샷. 시계열 데이터.

```sql
CREATE TABLE ranking_snapshots (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  target_id       TEXT NOT NULL,
  rank            INTEGER,                     -- 순위 (NULL이면 범위 밖)
  page            INTEGER,                     -- 검색 결과 페이지 번호
  position        INTEGER,                     -- 페이지 내 위치
  total_results   INTEGER,                     -- 전체 검색 결과 수
  rank_change     INTEGER DEFAULT 0,           -- 이전 대비 변동
  metadata        TEXT NOT NULL DEFAULT '{}',  -- JSON: 추가 정보
  -- NAVER_PLACE: { "review_count", "rating", "category", "area" }
  -- NAVER_SHOPPING: { "price", "review_count", "mall_name", "ad_flag" }
  crawled_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (target_id) REFERENCES ranking_targets(id)
);
CREATE INDEX idx_ranking_snapshots_target_time ON ranking_snapshots(target_id, crawled_at);
CREATE INDEX idx_ranking_snapshots_time ON ranking_snapshots(crawled_at);
```

### ranking_competitors

경쟁사 정보. target과 동일 키워드에서 추적할 경쟁 대상.

```sql
CREATE TABLE ranking_competitors (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  target_id       TEXT NOT NULL,               -- 연결된 ranking_target
  name            TEXT NOT NULL,               -- 경쟁사 이름
  url             TEXT,                        -- 경쟁사 URL
  identifier      TEXT NOT NULL,               -- 크롤링 시 식별 값 (업체명/상품명)
  last_rank       INTEGER,                     -- 최근 순위
  last_rank_change INTEGER DEFAULT 0,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (target_id) REFERENCES ranking_targets(id)
);
CREATE INDEX idx_ranking_competitors_target ON ranking_competitors(target_id, is_active);
```

#### ranking_competitor_snapshots

경쟁사 순위 스냅샷.

```sql
CREATE TABLE ranking_competitor_snapshots (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  competitor_id   TEXT NOT NULL,
  snapshot_id     TEXT NOT NULL,               -- 동일 크롤링 시점의 target 스냅샷
  rank            INTEGER,
  page            INTEGER,
  position        INTEGER,
  rank_change     INTEGER DEFAULT 0,
  metadata        TEXT NOT NULL DEFAULT '{}',
  crawled_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (competitor_id) REFERENCES ranking_competitors(id),
  FOREIGN KEY (snapshot_id) REFERENCES ranking_snapshots(id)
);
CREATE INDEX idx_competitor_snapshots_competitor ON ranking_competitor_snapshots(competitor_id, crawled_at);
```

### ranking_alerts

순위 변동 알림 설정.

```sql
CREATE TABLE ranking_alerts (
  id              TEXT PRIMARY KEY DEFAULT (uuid()),
  target_id       TEXT NOT NULL,
  alert_type      TEXT NOT NULL,               -- RANK_DROP | RANK_RISE | TARGET_REACHED | COMPETITOR_OVERTAKE | CRAWL_FAILURE
  threshold       INTEGER,                     -- 임계값 (DROP/RISE: 순위 변동 폭, FAILURE: 연속 실패 횟수)
  channels        TEXT NOT NULL DEFAULT '[]',  -- JSON: 알림 채널 ["SLACK", "EMAIL"]
  recipients      TEXT NOT NULL DEFAULT '[]',  -- JSON: 수신자 목록
  cooldown_min    INTEGER NOT NULL DEFAULT 60, -- 동일 알림 재발송 대기 시간 (분)
  last_triggered_at TEXT,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_by      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (target_id) REFERENCES ranking_targets(id)
);
CREATE INDEX idx_ranking_alerts_target ON ranking_alerts(target_id, alert_type, is_active);
```

## 2. KV 키 구조

| Key Pattern | Value | TTL |
|------------|-------|-----|
| `rank:latest:{target_id}` | `{rank, rank_change, crawled_at}` | 크롤링 주기 × 2 |
| `rank:competitors:{target_id}` | `[{name, rank, rank_change}]` | 크롤링 주기 × 2 |
| `rank:chart:{target_id}:{period}` | `[{date, rank}]` | 1시간 |
| `rank:crawl_lock:{target_id}` | `true` | 10분 (중복 크롤링 방지) |

## 3. HQ API Endpoints

### Target 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/ranking-targets` | 대상 목록 (필터: platform, status, distributor) |
| POST | `/api/hq/ranking-targets` | 대상 등록 |
| GET | `/api/hq/ranking-targets/:id` | 대상 상세 |
| PUT | `/api/hq/ranking-targets/:id` | 대상 수정 |
| DELETE | `/api/hq/ranking-targets/:id` | 대상 삭제 (소프트) |
| POST | `/api/hq/ranking-targets/:id/crawl-now` | 즉시 크롤링 실행 |
| PUT | `/api/hq/ranking-targets/:id/pause` | 크롤링 일시 중지 |
| PUT | `/api/hq/ranking-targets/:id/resume` | 크롤링 재개 |

### Snapshot 조회

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/ranking-targets/:id/snapshots` | 스냅샷 목록 (기간 필터) |
| GET | `/api/hq/ranking-targets/:id/chart-data` | 차트용 시계열 데이터 |
| GET | `/api/hq/ranking-targets/:id/summary` | 기간 요약 (평균, 최고, 최저, 변동) |

### Competitor 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/ranking-targets/:id/competitors` | 경쟁사 목록 |
| POST | `/api/hq/ranking-targets/:id/competitors` | 경쟁사 등록 |
| PUT | `/api/hq/ranking-competitors/:id` | 경쟁사 수정 |
| DELETE | `/api/hq/ranking-competitors/:id` | 경쟁사 삭제 |
| GET | `/api/hq/ranking-targets/:id/comparison` | 경쟁사 비교 데이터 |

### Report 생성

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/hq/ranking-reports/generate` | 리포트 생성 요청 |
| GET | `/api/hq/ranking-reports` | 리포트 목록 |
| GET | `/api/hq/ranking-reports/:id/download` | 리포트 다운로드 (Presigned URL) |

### Alert 관리

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/hq/ranking-targets/:id/alerts` | 알림 설정 목록 |
| POST | `/api/hq/ranking-targets/:id/alerts` | 알림 설정 생성 |
| PUT | `/api/hq/ranking-alerts/:id` | 알림 설정 수정 |
| DELETE | `/api/hq/ranking-alerts/:id` | 알림 설정 삭제 |

## 4. Client (총판) API Endpoints

총판 사용자가 자신의 추적 대상을 관리하는 API.

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/client/ranking-targets` | 내 대상 목록 |
| POST | `/api/client/ranking-targets` | 대상 등록 |
| GET | `/api/client/ranking-targets/:id` | 대상 상세 + 최신 순위 |
| PUT | `/api/client/ranking-targets/:id` | 대상 수정 |
| DELETE | `/api/client/ranking-targets/:id` | 대상 삭제 |
| GET | `/api/client/ranking-targets/:id/snapshots` | 스냅샷 조회 |
| GET | `/api/client/ranking-targets/:id/chart-data` | 차트 데이터 |
| GET | `/api/client/ranking-targets/:id/competitors` | 경쟁사 목록 |
| POST | `/api/client/ranking-targets/:id/competitors` | 경쟁사 등록 |
| GET | `/api/client/ranking-targets/:id/comparison` | 경쟁사 비교 |
| POST | `/api/client/ranking-reports/generate` | 리포트 생성 |
| GET | `/api/client/ranking-reports` | 리포트 목록 |
| GET | `/api/client/ranking-overview` | 전체 대상 순위 요약 대시보드 |

> 모든 Client API는 `distributor_id` scope가 강제 적용됨.

## 5. Queue 메시지 구조

### 크롤링 작업

```json
{
  "type": "RANKING_CRAWL",
  "target_id": "target_uuid",
  "platform": "NAVER_PLACE",
  "keyword": "강남 맛집",
  "config": {
    "search_params": {},
    "competitor_ids": ["comp_1", "comp_2"]
  },
  "retry_count": 0
}
```

### 알림 이벤트

```json
{
  "type": "RANKING_ALERT",
  "alert_type": "RANK_DROP",
  "target_id": "target_uuid",
  "data": {
    "keyword": "강남 맛집",
    "platform": "NAVER_PLACE",
    "previous_rank": 3,
    "current_rank": 12,
    "rank_change": -9,
    "target_name": "강남 맛집 A"
  }
}
```

## 6. 비즈니스 규칙

| 규칙 | 설명 |
|------|------|
| 크롤링 최소 주기 30분 | 서버 부하 및 차단 방지 |
| 중복 크롤링 방지 | KV lock (`rank:crawl_lock`) 사용 |
| 스냅샷 보존 기간 | 90일 (이후 daily 집계만 보존) |
| 경쟁사 최대 10개/target | 크롤링 부하 제한 |
| Client는 자신의 target만 | distributor_id scope 강제 |
| 크롤링 실패 3회 시 DEGRADED | 5회 시 ERROR, 수동 복구 필요 |
| 알림 cooldown 기본 60분 | 동일 알림 반복 발송 방지 |
| 리포트 생성은 비동기 | Queue → Worker → R2 저장 → 알림 |
