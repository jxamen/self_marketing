---
description: 린트 + TypeScript 타입 체크 + 프로덕션 빌드를 순차 실행해 앱 상태를 검증하고 결과를 요약 보고.
allowed-tools: Bash
---

# /verify-app 커맨드

린트 + 타입 체크 + 빌드를 순차 실행하여 앱 상태를 검증합니다.

## 사용법
```
/verify-app
```

## 동작 순서

1. **린트 검사**
   ```bash
   npm run lint
   ```
   - 에러 있으면 목록 출력 후 계속 진행

2. **TypeScript 타입 체크**
   ```bash
   npx tsc --noEmit
   ```
   - 타입 에러 목록 출력

3. **프로덕션 빌드**
   ```bash
   npm run build
   ```
   - 빌드 성공/실패 보고
   - 실패 시 에러 분석

4. **결과 요약**
   ```
   ✓ Lint: PASS (경고 N건)
   ✓ TypeScript: PASS
   ✓ Build: PASS
   
   또는
   
   ✗ Lint: FAIL (에러 N건)
   ✓ TypeScript: PASS
   ✗ Build: FAIL (에러 내용)
   ```

## 주의사항
- 빌드 산출물은 `.next/` 에 생성됨 (gitignore 대상)
- D1 바인딩이 필요한 코드는 `wrangler` 환경에서 별도 검증 필요
