/**
 * 클라이언트 LNB 메뉴 설정 — HQ/총판 모두에서 편집 가능한 커스터마이즈 스키마.
 * distributors.themeJson 의 `menuConfig` 필드로 저장.
 * 그룹/아이템 추가/삭제는 불가(키는 고정) — 이름, 순서, 그룹 사용여부만 수정.
 */

export type MenuGroupKey = "home" | "service" | "finance" | "settings" | "support";

export type MenuItemConfig = {
    key: string;          // 고정 식별자 (href 매핑에 사용)
    label: string;        // 표시명 (편집 가능)
    order: number;
    iconKey?: string;     // 아이콘 식별자 (client-menu-icons 에 정의, 없으면 기본값)
    visible?: boolean;    // 메뉴 표시 여부 (기본값 true)
};

export type MenuGroupConfig = {
    key: MenuGroupKey;
    title: string;        // 편집 가능 (홈 그룹은 빈 문자열 허용)
    enabled: boolean;     // 그룹 사용 여부
    order: number;
    items: MenuItemConfig[];
};

export type MenuConfig = {
    groups: MenuGroupConfig[];
};

/** 기본 메뉴 설정 — 현재 ClientSidebar 하드코딩 구조 그대로 */
export const DEFAULT_MENU_CONFIG: MenuConfig = {
    groups: [
        {
            key: "home",
            title: "",
            enabled: true,
            order: 0,
            items: [
                { key: "dashboard", label: "홈", order: 0, iconKey: "home" },
            ],
        },
        {
            key: "service",
            title: "서비스",
            enabled: true,
            order: 1,
            items: [
                { key: "products", label: "상품", order: 0, iconKey: "product" },
                { key: "orders", label: "주문내역", order: 1, iconKey: "order" },
            ],
        },
        {
            key: "finance",
            title: "재무",
            enabled: true,
            order: 2,
            items: [
                { key: "wallet", label: "포인트/지갑", order: 0, iconKey: "wallet" },
                { key: "charge", label: "충전 관리", order: 1, iconKey: "charge" },
            ],
        },
        {
            key: "settings",
            title: "설정",
            enabled: true,
            order: 3,
            items: [
                { key: "profile", label: "내 정보", order: 0, iconKey: "profile" },
            ],
        },
        {
            key: "support",
            title: "고객지원",
            enabled: true,
            order: 4,
            items: [
                { key: "notices", label: "공지사항", order: 0, iconKey: "bell" },
                { key: "faqs", label: "FAQ", order: 1, iconKey: "document" },
            ],
        },
    ],
};

/** themeJson 에서 menuConfig 를 안전하게 파싱 + 기본값 병합 */
export function resolveMenuConfig(themeJson: string | null | undefined): MenuConfig {
    if (!themeJson) return DEFAULT_MENU_CONFIG;
    try {
        const parsed = JSON.parse(themeJson) as { menuConfig?: Partial<MenuConfig> };
        if (!parsed.menuConfig?.groups) return DEFAULT_MENU_CONFIG;
        return mergeMenuConfig(parsed.menuConfig);
    } catch {
        return DEFAULT_MENU_CONFIG;
    }
}

/** 부분 설정을 기본값과 병합 (누락된 그룹/아이템은 기본값으로 보완) */
export function mergeMenuConfig(partial: Partial<MenuConfig>): MenuConfig {
    const overrideGroups = partial.groups ?? [];
    const groups = DEFAULT_MENU_CONFIG.groups.map((defaultGroup) => {
        const override = overrideGroups.find((g) => g?.key === defaultGroup.key);
        if (!override) return defaultGroup;
        const items = defaultGroup.items.map((defaultItem) => {
            const itemOverride = override.items?.find((i) => i?.key === defaultItem.key);
            if (!itemOverride) return defaultItem;
            return {
                key: defaultItem.key,
                label: itemOverride.label ?? defaultItem.label,
                order: itemOverride.order ?? defaultItem.order,
                iconKey: itemOverride.iconKey ?? defaultItem.iconKey,
                visible: itemOverride.visible ?? defaultItem.visible ?? true,
            };
        });
        return {
            key: defaultGroup.key,
            title: override.title ?? defaultGroup.title,
            enabled: override.enabled ?? defaultGroup.enabled,
            order: override.order ?? defaultGroup.order,
            items,
        };
    });
    return { groups };
}
