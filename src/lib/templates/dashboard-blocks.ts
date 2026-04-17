/**
 * 대시보드 블록 시스템
 *
 * 총판이 클라이언트 대시보드에 노출되는 각 섹션(블록)의
 * 노출 여부/순서/너비를 개별 제어한다.
 * 저장 위치: themeJson.dashboardBlocks
 */

export type DashboardBlockId =
    | "title"
    | "subtitle"
    | "banner"
    | "balance-stats"
    | "quick-links"
    | "recent-orders"
    | "products-highlight"
    | "notices"
    | "faqs"
    | "charge-summary"
    | "point-activity";

export type DashboardBlockColSpan = 1 | 2;

export type DashboardBlock = {
    id: DashboardBlockId;
    enabled: boolean;
    order: number;
    colSpan: DashboardBlockColSpan; // 2 = full width, 1 = half
    variant?: string;                // 블록별 시각 variant (기본값은 "default")
    color?: string;                  // 블록별 강조 컬러 (hex). 컬러형 블록만 사용
};

/**
 * 컬러 커스터마이즈를 지원하는 블록 — 편집기에서 컬러 피커 노출.
 * 모든 블록에 대해 활성화 시, 해당 블록 영역에 --color-primary 등을 오버라이드한다.
 * (블록 내부의 bg-primary, text-primary 가 자동으로 지정 컬러를 따른다)
 */
export const COLORABLE_BLOCKS: DashboardBlockId[] = [
    "title", "subtitle", "banner", "balance-stats", "quick-links",
    "recent-orders", "charge-summary", "point-activity",
    "products-highlight", "notices", "faqs",
];

/** 블록별 사용 가능 variant 정의 */
export const BLOCK_VARIANTS: Record<DashboardBlockId, { id: string; name: string }[]> = {
    title: [
        { id: "default", name: "기본 (큰 제목)" },
        { id: "centered", name: "중앙 정렬" },
        { id: "label", name: "작은 라벨" },
    ],
    subtitle: [
        { id: "default", name: "기본" },
        { id: "muted", name: "흐린색 작게" },
        { id: "pill", name: "뱃지 스타일" },
    ],
    banner: [
        { id: "gradient", name: "그라디언트" },
        { id: "solid", name: "단색 프라이머리" },
        { id: "dark", name: "다크 테마" },
    ],
    "balance-stats": [
        { id: "cards-4", name: "4 카드" },
        { id: "big-hero", name: "큰 숫자 + 서브" },
        { id: "compact-row", name: "한 줄 압축" },
    ],
    "charge-summary": [
        { id: "default", name: "기본" },
        { id: "hero", name: "컬러 히어로" },
        { id: "minimal", name: "미니멀" },
    ],
    "point-activity": [
        { id: "default", name: "진행바" },
        { id: "big-number", name: "큰 숫자" },
        { id: "card", name: "카드" },
    ],
    "quick-links": [
        { id: "buttons", name: "버튼 나열" },
        { id: "cards", name: "카드 그리드" },
        { id: "pills", name: "필 스타일" },
    ],
    "recent-orders": [
        { id: "table", name: "테이블" },
        { id: "list", name: "리스트" },
        { id: "compact", name: "컴팩트" },
    ],
    "products-highlight": [
        { id: "cards", name: "카드 그리드" },
        { id: "list", name: "리스트" },
        { id: "compact", name: "컴팩트" },
    ],
    notices: [
        { id: "list", name: "리스트" },
        { id: "card", name: "카드" },
        { id: "compact", name: "컴팩트" },
    ],
    faqs: [
        { id: "list", name: "리스트" },
        { id: "accordion", name: "아코디언" },
        { id: "grouped", name: "카테고리 그룹" },
    ],
};

export function resolveBlockVariant(id: DashboardBlockId, variant: string | undefined): string {
    const list = BLOCK_VARIANTS[id];
    if (variant && list.some((v) => v.id === variant)) return variant;
    return list[0]?.id ?? "default";
}

export type DashboardBlockMeta = {
    id: DashboardBlockId;
    label: string;
    description: string;
    category: "타이틀" | "결제/포인트" | "주문" | "상품" | "공지/FAQ" | "기타";
};

export const DASHBOARD_BLOCK_META: DashboardBlockMeta[] = [
    { id: "title",          label: "타이틀",       description: "페이지 제목 텍스트",                category: "타이틀" },
    { id: "subtitle",       label: "서브타이틀",   description: "페이지 제목 아래 설명",             category: "타이틀" },
    { id: "banner",         label: "히어로 배너",  description: "그라디언트 환영 배너 + 잔액 강조",  category: "기타" },
    { id: "balance-stats",  label: "잔액 통계",    description: "보유 포인트/총 충전/총 사용 카드",  category: "결제/포인트" },
    { id: "charge-summary", label: "충전 요약",    description: "최근 충전 요청 상태 요약",          category: "결제/포인트" },
    { id: "point-activity", label: "포인트 내역",  description: "최근 포인트 증감 내역",             category: "결제/포인트" },
    { id: "quick-links",    label: "빠른 링크",    description: "충전/주문/상품 바로가기 버튼",      category: "주문" },
    { id: "recent-orders",  label: "최근 주문",    description: "최근 주문 5건 리스트",              category: "주문" },
    { id: "products-highlight", label: "추천 상품", description: "상품 3개 하이라이트 카드",         category: "상품" },
    { id: "notices",        label: "공지사항",     description: "최신 공지 5건",                     category: "공지/FAQ" },
    { id: "faqs",           label: "FAQ",          description: "자주 묻는 질문 5개",                category: "공지/FAQ" },
];

export const DEFAULT_DASHBOARD_BLOCKS: DashboardBlock[] = [
    { id: "title",              enabled: true,  order: 10,  colSpan: 2, variant: "default" },
    { id: "subtitle",           enabled: true,  order: 20,  colSpan: 2, variant: "default" },
    { id: "banner",             enabled: false, order: 30,  colSpan: 2, variant: "gradient" },
    { id: "balance-stats",      enabled: true,  order: 40,  colSpan: 2, variant: "cards-4" },
    { id: "quick-links",        enabled: true,  order: 50,  colSpan: 2, variant: "buttons" },
    { id: "recent-orders",      enabled: true,  order: 60,  colSpan: 2, variant: "table" },
    { id: "charge-summary",     enabled: false, order: 70,  colSpan: 1, variant: "default" },
    { id: "point-activity",     enabled: false, order: 80,  colSpan: 1, variant: "default" },
    { id: "products-highlight", enabled: false, order: 90,  colSpan: 2, variant: "cards" },
    { id: "notices",            enabled: true,  order: 100, colSpan: 1, variant: "list" },
    { id: "faqs",               enabled: true,  order: 110, colSpan: 1, variant: "list" },
];

/** 저장된 설정 + 기본값 병합 — 새 블록이 추가되어도 누락 없이 동작 */
export function mergeDashboardBlocks(saved: Partial<DashboardBlock>[] | undefined): DashboardBlock[] {
    const byId = new Map<string, DashboardBlock>();
    for (const b of DEFAULT_DASHBOARD_BLOCKS) byId.set(b.id, { ...b });
    if (Array.isArray(saved)) {
        for (const s of saved) {
            if (!s.id) continue;
            const existing = byId.get(s.id);
            if (!existing) continue;
            byId.set(s.id, {
                ...existing,
                enabled: typeof s.enabled === "boolean" ? s.enabled : existing.enabled,
                order: typeof s.order === "number" ? s.order : existing.order,
                colSpan: s.colSpan === 1 || s.colSpan === 2 ? s.colSpan : existing.colSpan,
                variant: typeof s.variant === "string" ? resolveBlockVariant(s.id as DashboardBlockId, s.variant) : existing.variant,
                color: typeof s.color === "string" && /^#[0-9a-fA-F]{6}$/.test(s.color) ? s.color : existing.color,
            });
        }
    }
    return Array.from(byId.values()).sort((a, b) => a.order - b.order);
}
