/**
 * 직원 메뉴 권한 시스템
 * - role별 기본 권한 + permissions_json으로 개별 오버라이드
 */

// 관리 가능한 메뉴 키 (사이드바 href 기반)
export const MENU_KEYS = [
    "dashboard",
    "products",
    "mission-pages",
    "orders",
    "ranking-place",
    "ranking-shop",
    "members",
    "reviewers",
    "distributors",
    "wallet",
    "charge",
    "settlement",
    "media",
    "notifications",
    "notices",
    "faqs",
    "staff",
    "audit-logs",
    "settings",
] as const;

export type MenuKey = (typeof MENU_KEYS)[number];

export const MENU_LABELS: Record<MenuKey, string> = {
    dashboard: "홈",
    products: "상품 관리",
    "mission-pages": "미션 페이지",
    orders: "주문 관리",
    "ranking-place": "플레이스 랭킹",
    "ranking-shop": "쇼핑 랭킹",
    members: "회원 관리",
    reviewers: "리뷰어 관리",
    distributors: "총판 관리",
    wallet: "포인트/지갑",
    charge: "충전 관리",
    settlement: "정산 관리",
    media: "매체 관리",
    notifications: "알림 관리",
    notices: "공지사항",
    faqs: "FAQ",
    staff: "직원 관리",
    "audit-logs": "감사 로그",
    settings: "설정",
};

export const MENU_GROUPS: { title?: string; keys: MenuKey[] }[] = [
    { keys: ["dashboard"] },
    { title: "서비스 관리", keys: ["products", "orders", "media", "mission-pages"] },
    { title: "랭킹 관리", keys: ["ranking-place", "ranking-shop"] },
    { title: "사용자 관리", keys: ["members", "reviewers", "distributors"] },
    { title: "재무", keys: ["wallet", "charge", "settlement"] },
    { title: "운영", keys: ["notifications", "notices", "faqs", "staff", "audit-logs", "settings"] },
];

// 역할별 기본 허용 메뉴
const ROLE_DEFAULTS: Record<string, MenuKey[]> = {
    hq_admin: [...MENU_KEYS],
    hq_ops: ["dashboard", "products", "mission-pages", "orders", "ranking-place", "ranking-shop", "members", "reviewers", "distributors", "media", "notifications", "notices", "faqs"],
    finance_ops: ["dashboard", "wallet", "charge", "settlement"],
    rv_ops: ["dashboard", "reviewers", "orders"],
};

export type PermissionsOverride = {
    allowed?: MenuKey[];
    denied?: MenuKey[];
};

/**
 * 최종 접근 가능 메뉴 계산
 * 1. role 기본 권한 가져오기
 * 2. permissions_json의 allowed 추가
 * 3. permissions_json의 denied 제거
 */
export function getAccessibleMenus(role: string, permissionsJson?: string | null): Set<MenuKey> {
    const defaults = ROLE_DEFAULTS[role] ?? [];
    const menus = new Set<MenuKey>(defaults);

    if (permissionsJson) {
        try {
            const override: PermissionsOverride = JSON.parse(permissionsJson);
            if (override.allowed) {
                for (const key of override.allowed) menus.add(key);
            }
            if (override.denied) {
                for (const key of override.denied) menus.delete(key);
            }
        } catch { /* invalid JSON, ignore */ }
    }

    // dashboard는 항상 허용
    menus.add("dashboard");

    return menus;
}

/**
 * 특정 경로가 허용되는지 확인
 */
export function isMenuAllowed(pathname: string, accessibleMenus: Set<MenuKey>): boolean {
    const key = pathname.replace(/^\//, "").split("/")[0] as MenuKey;
    if (!key || key === "dashboard") return true;
    return accessibleMenus.has(key);
}
