# 디자인 시스템 (Stripe 기반)

> **최종 업데이트**: 2026-04-17 (2026-04-16 테이블 폰트 사이즈 규칙 반영)

## 1. 디자인 원칙

- **깔끔하고 미니멀**: 불필요한 장식 요소 제거
- **정보 밀도**: 한 화면에 충분한 정보, 스크롤 최소화
- **일관성**: 동일한 패턴 반복, 예외 최소화
- **접근성**: 충분한 색상 대비, 명확한 레이블

## 2. 색상 토큰

### Primary
| 토큰 | 값 | 용도 |
|------|-----|------|
| `--color-primary` | `#533afd` | CTA 버튼, 링크, 액센트 |
| `--color-primary-hover` | `#4530d4` | 호버 상태 |
| `--color-primary-light` | `#f0ecff` | 배지, 배경 하이라이트 |

### Neutral
| 토큰 | 값 | 용도 |
|------|-----|------|
| `--color-heading` | `#061b31` | 딥 네이비 헤딩 |
| `--color-text` | `#3c4257` | 본문 텍스트 |
| `--color-text-secondary` | `#697386` | 보조 텍스트 |
| `--color-border` | `#e3e8ee` | 보더 |
| `--color-bg` | `#ffffff` | 기본 배경 |
| `--color-bg-secondary` | `#f7f8fa` | 보조 배경 |

### Semantic
| 토큰 | 값 | 용도 |
|------|-----|------|
| `--color-success` | `#0ea371` | 성공, 활성 |
| `--color-warning` | `#e6a117` | 경고 |
| `--color-error` | `#cd3d64` | 에러, 삭제 |
| `--color-info` | `#4c8bf5` | 정보 |

## 3. 타이포그래피

| 토큰 | 값 |
|------|-----|
| `--font-family` | `'Inter', -apple-system, sans-serif` |
| `--font-size-xs` | `12px` |
| `--font-size-sm` | `14px` |
| `--font-size-base` | `16px` |
| `--font-size-lg` | `18px` |
| `--font-size-xl` | `20px` |
| `--font-size-2xl` | `24px` |
| `--font-size-3xl` | `30px` |

### Weight 규칙
- **헤드라인**: `font-weight: 300` (라이트 — Stripe 시그니처)
- **본문**: `font-weight: 400`
- **강조**: `font-weight: 500` (medium)
- **볼드**: `font-weight: 600`

### 숫자 규칙
- 모든 숫자/금액: `font-variant-numeric: tabular-nums`
- OpenType: `font-feature-settings: 'ss01', 'tnum'`

### 영역별 레이아웃 가로 너비 (2026-04-16 확정)

Root layout (`src/app/layout.tsx`) 에는 max-w 없음. 각 영역 shell 내부에서 관리.

| 영역 | max-width | 위치 |
|------|-----------|------|
| HQ 통합 어드민 | `max-w-[1720px]` | `src/app/(admin)/AdminContent.tsx` |
| 총판 / 클라이언트 / 매체 포탈 | `max-w-[1440px]` | 각 shell 내부 main wrapper |

- HQ 는 테이블이 많아 더 넓은 공간 필요 (사용자 요청)
- Header/Sidebar 는 `fixed` 라 viewport 기준 동작 — max-w 제약 없음
- 신규 영역 추가 시: `<div className="mx-auto w-full max-w-[...]">` shell main 내부 래퍼로 적용. Root 에 max-w 다시 넣지 말 것.

### 테이블 폰트 사이즈 규칙 (2026-04-16 확정)

모든 관리자(HQ/총판/매체/클라이언트) 화면의 테이블은 아래 값을 **기본값**으로 고정. 한 테이블 내부에서 행별로 다른 크기 사용 금지(셀 override 금지).

| 용도 | Tailwind 클래스 | 설명 |
|------|----------------|------|
| 테이블 본문 행 | `text-[14px]` | `<tbody>` 기본 텍스트. `<table>` 레벨에 지정 권장 |
| 테이블 헤더 행 | `text-[13px]` | `<thead>` — 약간 작고 `text-foreground-secondary` 또는 `text-muted` |
| 상태/수량 배지 | `text-[12px]` | 짧은 레이블 (published, v3, 오늘 등) |
| 행 내부 버튼/링크 | `text-[12px]` | "미리보기", "삭제" 같은 보조 액션 |
| 셀 padding | `px-4 py-3` | 이전 `py-2.5` 대비 업. 행 높이 확보로 가독성 향상 |

**적용 예시**
```tsx
<table className="w-full min-w-[700px] text-[14px]">
    <thead className="text-[13px] text-foreground-secondary">
        <tr>
            <th className="px-4 py-3 text-left">제목</th>
            ...
        </tr>
    </thead>
    <tbody>
        <tr>
            <td className="px-4 py-3">{r.title}</td>
            <td className="px-4 py-3 text-muted">{r.code}</td>
            <td className="px-4 py-3">
                <span className="rounded px-2 py-0.5 text-[12px] font-medium bg-success/10 text-success">
                    {r.status}
                </span>
            </td>
        </tr>
    </tbody>
</table>
```

**금지 사항**
- `text-[11px]` 이하 테이블 텍스트 (가독성 저하)
- 같은 테이블에서 행마다 다른 폰트 크기 사용 (ex. 어떤 행은 13px, 어떤 행은 14px)
- 강조를 위해 폰트 크기 키우기 → **굵기(font-weight) 또는 색상** 으로만 강조

## 4. 스페이싱

| 토큰 | 값 |
|------|-----|
| `--space-1` | `4px` |
| `--space-2` | `8px` |
| `--space-3` | `12px` |
| `--space-4` | `16px` |
| `--space-5` | `20px` |
| `--space-6` | `24px` |
| `--space-8` | `32px` |
| `--space-10` | `40px` |
| `--space-12` | `48px` |

## 5. 엘리베이션 (그림자)

| 레벨 | 값 |
|------|-----|
| `--shadow-sm` | `0 1px 3px rgba(50,50,93,0.12), 0 1px 2px rgba(0,0,0,0.08)` |
| `--shadow-md` | `0 4px 6px rgba(50,50,93,0.12), 0 1px 3px rgba(0,0,0,0.08)` |
| `--shadow-lg` | `0 13px 27px rgba(50,50,93,0.25), 0 8px 16px rgba(0,0,0,0.1)` |
| `--shadow-xl` | `0 30px 60px rgba(50,50,93,0.25), 0 18px 36px rgba(0,0,0,0.15)` |

> 블루 틴티드 그림자: `rgba(50,50,93,*)` 계열 사용 (순수 검정 그림자 금지)

## 6. Border Radius

| 토큰 | 값 | 용도 |
|------|-----|------|
| `--radius-sm` | `4px` | 입력, 배지 |
| `--radius-md` | `6px` | 카드, 버튼 |
| `--radius-lg` | `8px` | 모달, 드롭다운 |

> 12px 이상의 큰 라운드 금지. pill 모양 금지.

## 7. UI 폰트 크기 규칙 (필수)

1. 한 영역 내 모든 행은 **동일한 폰트 크기**
2. 셀별 font-size override 금지
3. 강조는 `font-medium`/`font-bold` 또는 색상으로
4. 헤더/본문 크기 차이는 허용

## 8. CSS Variables 필수 — 색상 하드코딩 금지

총판별 화이트라벨이 핵심이므로, **컴포넌트에 색상값을 직접 쓰지 말 것.**

```tsx
// ✅ CSS Variable (Tailwind 매핑)
<button className="bg-primary text-primary-foreground hover:bg-primary/90">주문하기</button>

// ❌ 하드코딩 (총판 테마 적용 불가)
<button className="bg-[#533afd] text-white">주문하기</button>

// ❌ Tailwind 기본색 직접 사용 (테마 무시)
<button className="bg-purple-600 text-white">주문하기</button>
```

### Tailwind Config 매핑
```javascript
// tailwind.config.ts — theme.extend.colors
colors: {
    primary: 'var(--color-primary)',
    'primary-foreground': 'var(--color-primary-fg)',
    secondary: 'var(--color-secondary)',
    background: 'var(--color-bg)',
    foreground: 'var(--color-fg)',
    muted: 'var(--color-muted)',
    border: 'var(--color-border)',
    heading: 'var(--color-heading)',
}
```

허용되는 직접 색상: `white`, `black`, `transparent`, `currentColor` 만

## 9. 컴포넌트 가이드

### Button
- Primary: `bg-primary text-white` (CTA만)
- Secondary: `border border-border text-text`
- Danger: `bg-error text-white` (삭제/위험 액션만)
- 높이: `36px` (sm) / `40px` (md) / `48px` (lg)
- radius: `--radius-md`

### Card
- `bg-white border border-border rounded-lg shadow-sm`
- 패딩: `--space-5` ~ `--space-6`
- 내부 구분선: `border-t border-border`

### Table
- 헤더: `text-text-secondary font-medium text-sm uppercase tracking-wider`
- 셀: `text-sm` 통일 (데이터 유형에 관계없이)
- hover: `bg-bg-secondary`
- 패딩: `--space-3` ~ `--space-4`

### Input
- 높이: `40px`
- border: `border-border`, focus: `border-primary ring-1 ring-primary`
- radius: `--radius-sm`
- 레이블: `text-sm font-medium text-text`

### Badge/Status
- 작은 도트 + 텍스트 조합
- 색상: success(녹), warning(황), error(적), info(청)
- radius: `--radius-sm`
- 크기: `text-xs`

## 10. 스타일 프리셋 시스템 (화이트라벨)

> **Phase 2 대상** — 총판별 프리셋 자동 스위칭은 프론트 시스템 단계에서 구현. Phase 1 에선 CSS Variables 토큰 기반 오버라이드까지만 지원.

총판별 다른 스타일 적용을 위한 프리셋 시스템:

| 프리셋 코드 | 톤 | 주요 컬러 | 폰트 |
|-------------|-----|-----------|------|
| `MINIMAL_LIGHT` | 미니멀 | #333/흰 | Pretendard |
| `MINIMAL_DARK` | 다크 | #F5F5F5/다크그레이 | Pretendard |
| `BRAND_ORANGE` | 에너지 | 주황+진회색 | Noto Sans KR |
| `BRAND_BLUE` | 신뢰 | 파랑+네이비 | Spoqa Han Sans |
| `PASTEL_WARM` | 따뜻한 | 코랄+아이보리 | Nanum Square |
| `PREMIUM_GOLD` | 고급 | 골드+블랙 | Noto Serif KR |
| `NEON_POP` | 트렌디 | 네온그린+퍼플 | Pretendard |
| `NATURE_GREEN` | 자연 | 그린+브라운 | Nanum Gothic |

### 적용 방식
1. SSR에서 `Host` → `distributor_themes` 조회 → `preset_code` + `token_overrides` 로드
2. `<html data-theme="preset_code">` + 인라인 `<style>` 으로 CSS Variables 주입
3. 컴포넌트는 CSS Variables만 참조 → 테마 교체 시 코드 변경 불필요
