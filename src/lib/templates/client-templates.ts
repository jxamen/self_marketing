/**
 * 클라이언트 포탈 페이지 템플릿 레지스트리
 *
 * HQ 어드민이 총판별로 각 슬롯(Header/LNB/Dashboard)의 variant를 선택할 수 있다.
 * 선택 결과는 distributors.themeJson.templates 에 저장된다.
 */

export type TemplateSlot = "header" | "lnb" | "footer" | "login" | "register" | "products" | "orders" | "wallet" | "order-form" | "charge" | "charge-modal" | "profile";

export type TemplateVariant = {
    id: string;
    name: string;
    description: string;
};

export const TEMPLATE_CATALOG: Record<TemplateSlot, TemplateVariant[]> = {
    header: [
        { id: "default", name: "기본형", description: "좌측 로고 · 우측 포인트/유저" },
        { id: "centered", name: "중앙 브랜드", description: "로고와 브랜드명을 헤더 중앙 배치" },
        { id: "brand-solid", name: "컬러 헤더", description: "프라이머리 색상 배경의 임팩트 헤더" },
        { id: "gradient", name: "그라디언트", description: "부드러운 컬러 그라디언트 배경" },
        { id: "glass", name: "글라스", description: "반투명 블러 효과의 모던 헤더" },
        { id: "compact", name: "컴팩트", description: "얇고 간결한 미니 헤더" },
    ],
    lnb: [
        { id: "default", name: "기본형", description: "아이콘 + 라벨 (256px)" },
        { id: "icon-only", name: "아이콘 전용", description: "축소된 좁은 사이드바 (64px)" },
        { id: "grouped-card", name: "그룹 카드", description: "메뉴 그룹을 카드로 구분" },
        { id: "dark", name: "다크 사이드바", description: "강제 다크 배경의 LNB" },
        { id: "floating", name: "플로팅", description: "여백 + 둥근 모서리 + 그림자" },
        { id: "minimal", name: "미니멀", description: "테두리/헤드라인 없이 깔끔한 구성" },
    ],
    footer: [
        { id: "none", name: "없음", description: "푸터 영역을 표시하지 않음" },
        { id: "simple", name: "심플 카피라이트", description: "브랜드명과 저작권 한 줄" },
        { id: "multi-column", name: "멀티 컬럼", description: "회사 정보 + 링크 3단 구성" },
        { id: "centered", name: "중앙 정렬", description: "브랜드 중앙 + 카피라이트 하단" },
        { id: "inline-links", name: "인라인 링크", description: "한 줄에 브랜드 + 링크 + 카피" },
        { id: "dark", name: "다크 푸터", description: "다크 배경의 푸터" },
    ],
    login: [
        { id: "default", name: "기본 폼", description: "좌측 정렬 로그인 폼" },
        { id: "split", name: "스플릿", description: "좌측 브랜드 배너 + 우측 폼" },
        { id: "card-centered", name: "카드 중앙", description: "컬러 배경에 카드형 폼" },
        { id: "minimal", name: "미니멀", description: "최소한의 장식, 입력만 강조" },
        { id: "full-gradient", name: "풀 그라디언트", description: "전체 그라디언트 배경 + 중앙 폼" },
        { id: "dark", name: "다크 모드", description: "다크 테마 카드형 폼" },
    ],
    register: [
        { id: "default", name: "기본 폼", description: "좌측 정렬 가입 폼" },
        { id: "split", name: "스플릿", description: "좌측 브랜드 배너 + 우측 폼" },
        { id: "card-centered", name: "카드 중앙", description: "컬러 배경에 카드형 폼" },
        { id: "stepped", name: "단계 표시", description: "진행 단계 인디케이터가 있는 폼" },
        { id: "minimal", name: "미니멀", description: "최소한의 장식의 심플 폼" },
        { id: "dark", name: "다크 모드", description: "다크 테마 카드형 폼" },
    ],
    products: [
        { id: "default", name: "테이블", description: "기본 테이블 뷰 (상품명 · 유형 · 단가)" },
        { id: "card-grid", name: "카드 그리드", description: "3열 카드 그리드. 시각적 강조" },
        { id: "compact-list", name: "컴팩트 리스트", description: "한 줄당 한 상품. 밀도 높음" },
        { id: "magazine", name: "매거진", description: "1개 히어로 + 작은 카드들" },
        { id: "horizontal", name: "가로 카드", description: "가로 방향 카드 리스트" },
        { id: "tile-mini", name: "미니 타일", description: "4~6열 컴팩트 타일 그리드" },
    ],
    orders: [
        { id: "default", name: "테이블", description: "기본 테이블 뷰" },
        { id: "timeline", name: "타임라인", description: "시간 순 타임라인 카드" },
        { id: "compact", name: "컴팩트", description: "간결한 한 줄 리스트" },
        { id: "kanban", name: "칸반", description: "상태별 칼럼 보드" },
        { id: "card-grid", name: "카드 그리드", description: "각 주문을 카드로 표시" },
        { id: "stripe", name: "스트라이프", description: "얇은 한 줄 스트립 형태" },
    ],
    wallet: [
        { id: "default", name: "탭 기본", description: "잔액/전체내역 탭 레이아웃" },
        { id: "dashboard", name: "대시보드", description: "상단 통계 카드 + 내역 리스트" },
        { id: "compact", name: "컴팩트", description: "밸런스 한 줄 + 내역 압축" },
        { id: "split", name: "좌우 분리", description: "좌측 잔액 카드 + 우측 내역" },
        { id: "stat-grid", name: "통계 그리드", description: "4분할 통계 + 테이블" },
        { id: "minimal", name: "미니멀", description: "테두리 없는 라인 리스트" },
    ],
    "order-form": [
        { id: "default", name: "2열 (요약 고정)", description: "좌측 폼 + 우측 고정 요약 사이드바" },
        { id: "stacked", name: "세로 단일", description: "폼 아래 요약이 순서대로 나열" },
        { id: "summary-top", name: "요약 상단", description: "상단 요약 배너 + 하단 입력 폼" },
        { id: "wizard", name: "스텝 위저드", description: "단계 인디케이터가 있는 폼" },
        { id: "card-sections", name: "카드 섹션", description: "필드 그룹별 카드로 분리" },
        { id: "compact-form", name: "컴팩트", description: "조밀한 한 컬럼 폼" },
    ],
    charge: [
        { id: "default", name: "통계 + 탭", description: "요약 카드 + 탭 + 내역 테이블" },
        { id: "card-list", name: "카드 리스트", description: "각 충전 요청을 카드로 표시" },
        { id: "compact", name: "컴팩트", description: "간결한 한 줄 리스트" },
        { id: "split", name: "좌우 분리", description: "좌측 통계 + 우측 테이블" },
        { id: "minimal", name: "미니멀", description: "통계 없이 테이블만" },
        { id: "kanban", name: "칸반", description: "상태별 카드 보드" },
    ],
    "charge-modal": [
        { id: "default", name: "기본형", description: "상단 입력 + 하단 계좌 안내 + 총 입금액" },
        { id: "split", name: "좌우 분할", description: "좌측 입력 폼 · 우측 입금 계좌 카드" },
        { id: "receipt", name: "영수증", description: "세금계산서 스타일의 라인 레이아웃" },
        { id: "stepped", name: "단계형", description: "금액 입력 → 계좌 확인 2단계 플로우" },
        { id: "compact", name: "컴팩트", description: "최소한의 여백, 조밀한 폼" },
        { id: "dark", name: "다크", description: "다크 배경 + 하이라이트 색상 강조" },
    ],
    profile: [
        { id: "default", name: "기본", description: "섹션별 카드 나열" },
        { id: "tabbed", name: "탭", description: "탭으로 기본/은행/사업자 분리" },
        { id: "sidebar", name: "사이드 메뉴", description: "좌측 메뉴 + 우측 콘텐츠" },
        { id: "minimal", name: "미니멀", description: "라벨 + 입력만 한 컬럼" },
        { id: "card-grid", name: "카드 그리드", description: "섹션을 2열 카드로" },
        { id: "two-column", name: "2컬럼", description: "라벨 좌측 · 입력 우측" },
    ],
};

export const DEFAULT_TEMPLATES: Record<TemplateSlot, string> = {
    header: "default",
    lnb: "default",
    footer: "simple",
    login: "default",
    register: "default",
    products: "default",
    orders: "default",
    wallet: "default",
    "order-form": "default",
    charge: "default",
    "charge-modal": "default",
    profile: "default",
};

export function resolveTemplate(slot: TemplateSlot, id: string | undefined): string {
    const list = TEMPLATE_CATALOG[slot];
    if (id && list.some((v) => v.id === id)) return id;
    return DEFAULT_TEMPLATES[slot];
}

/**
 * 슬롯별 컬러 커스터마이즈를 지원하는 슬롯 목록 (UI에서 컬러 피커 노출).
 * 각 variant 컴포넌트는 useTemplateColor(slot) 으로 색상을 읽어
 * 컬러형 영역(헤더 배경, 히어로 카드, 그라디언트 등)에 적용한다.
 */
export const TEMPLATE_COLORABLE_SLOTS: TemplateSlot[] = [
    "header", "lnb", "footer", "login", "register",
    "products", "orders", "wallet", "order-form", "charge", "charge-modal", "profile",
];

export type TemplateColors = Partial<Record<TemplateSlot, string>>;
