---
description: 린트 → 커밋 → 푸시를 순차 실행. 사용자가 메시지를 주면 그대로, 미제공 시 변경 분석 후 Conventional Commits 형식으로 자동 생성.
argument-hint: "[커밋 메시지 (선택)]"
allowed-tools: Bash, Read, Grep
---

# /commit-push 커맨드

린트 → 커밋 → 푸시를 자동으로 수행합니다.

## 사용법
```
/commit-push [커밋 메시지 (선택)]
```

## 동작 순서

1. **코드 포맷팅 & 린트**
   ```bash
   npm run lint
   ```
   - 실패 시 자동 수정 시도 후 재실행
   - 수정 불가능한 에러는 사용자에게 보고 후 중단

2. **변경 사항 확인**
   ```bash
   git status
   git diff --staged
   git diff
   ```
   - 변경 파일이 없으면 "커밋할 내용이 없습니다" 보고 후 종료

3. **커밋 메시지 생성**
   - 사용자가 메시지를 제공한 경우: 그대로 사용
   - 미제공 시: 변경 내용을 분석하여 Conventional Commits 형식으로 자동 생성
   - 형식: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `style:`, `perf:`
   - 한글 제목 + 영어 본문 허용

4. **스테이징 & 커밋**
   ```bash
   git add [변경된 파일들]
   git commit -m "메시지"
   ```
   - `.env`, credentials, secrets 파일 자동 제외
   - 커밋 실패 시 원인 분석 후 보고

5. **푸시**
   ```bash
   git push origin [현재 브랜치]
   ```
   - 리모트 미설정 시 사용자에게 확인
   - 충돌 시 `pull --rebase` 제안

## 주의사항
- `.env`, `.env.local`, `*.key`, `*.pem` 파일은 절대 커밋하지 않음
- `node_modules/`, `.next/`, `.wrangler/` 는 `.gitignore`에 포함 확인
- main/master 브랜치 직접 푸시 전 사용자 확인
