---
description: 특정 도메인의 .claude/docs/domains/{도메인}/ 문서와 실제 코드(서비스·라우트·스키마)의 정합성을 점검하고 불일치를 보고.
argument-hint: "{도메인명} — auth, products, orders, distributors, participation, media, notifications, ranking, reviewer, charge, mission-builder, settlement"
allowed-tools: Read, Grep, Glob
---

# /check-domain 커맨드

도메인 문서와 실제 코드의 정합성을 점검합니다.

## 사용법
```
/check-domain {도메인명}
```

예: `/check-domain auth`, `/check-domain orders`, `/check-domain reviewer`

## 동작 순서

1. **도메인 문서 로드**
   - `.claude/docs/domains/{도메인명}/README.md` — 개요
   - `.claude/docs/domains/{도메인명}/business-flow.md` — 비즈니스 플로우
   - `.claude/docs/domains/{도메인명}/data-structure.md` — DB 스키마, API 엔드포인트

2. **코드 탐색**
   - 관련 파일 검색 (서비스, 라우트, 모델, 컴포넌트)
   - API 엔드포인트 매칭
   - DB 테이블/컬럼 매칭

3. **정합성 검증**
   - 문서에 기술된 API가 코드에 존재하는지
   - 코드에 존재하는 API가 문서에 기록되어 있는지
   - DB 스키마 변경이 문서에 반영되어 있는지
   - 비즈니스 플로우와 실제 로직 일치 여부

4. **결과 보고**
   ```
   도메인: {name}
   
   ✓ 일치 항목: N건
   ✗ 불일치 항목:
     - [API] POST /v1/hq/xxx — 코드 있음, 문서 누락
     - [DB] column xyz — 문서 있음, 코드에서 미사용
     - [Flow] 상태 전이 A→B — 문서와 코드 불일치
   
   권장 조치:
     1. data-structure.md 에 POST /v1/hq/xxx 추가
     2. ...
   ```

5. **자동 갱신 제안**
   - **읽기 전용 기본**: 불일치 목록과 권장 조치만 보고
   - 문서 수정이 필요하면 사용자에게 명시적 승인 요청 후 Edit tool 사용

## 주의사항
- 문서가 없는 도메인은 생성 제안 (자동 생성 금지)
- 코드가 아직 없는 항목은 "미구현" 표시
- 기획 문서(리워드플랫폼_기획문서.md)와의 정합성도 함께 확인
