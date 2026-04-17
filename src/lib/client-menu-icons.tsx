import type { ReactNode } from "react";

/**
 * 클라이언트 LNB 에서 선택 가능한 아이콘 카탈로그.
 * key 로 식별해서 MenuItemConfig.iconKey 에 저장.
 * 아이콘은 항상 `currentColor` 스트로크 — 테마 색에 자동으로 맞춰진다.
 */

export type IconKey =
    | "home" | "dashboard" | "chart" | "trend"
    | "product" | "box" | "tag" | "cart"
    | "order" | "document" | "clipboard" | "list"
    | "wallet" | "coin" | "card" | "dollar"
    | "charge" | "plus-circle" | "bolt" | "battery"
    | "profile" | "user" | "settings" | "cog"
    | "bell" | "star" | "heart" | "shield"
    | "folder" | "calendar" | "experience";

export const ICON_LABELS: Record<IconKey, string> = {
    home: "홈",
    dashboard: "대시보드",
    chart: "차트",
    trend: "트렌드",
    product: "상품",
    box: "박스",
    tag: "태그",
    cart: "장바구니",
    order: "주문",
    document: "문서",
    clipboard: "클립보드",
    list: "리스트",
    wallet: "지갑",
    coin: "코인",
    card: "카드",
    dollar: "달러",
    charge: "충전",
    "plus-circle": "플러스",
    bolt: "볼트",
    battery: "배터리",
    profile: "프로필",
    user: "유저",
    settings: "설정",
    cog: "톱니",
    bell: "알림",
    star: "별",
    heart: "하트",
    shield: "방패",
    folder: "폴더",
    calendar: "캘린더",
    experience: "체험단",
};

const S = 20;
const sw = 1.3;

function base(children: ReactNode) {
    return (
        <svg width={S} height={S} viewBox="0 0 20 20" fill="none">
            {children}
        </svg>
    );
}

export const ICON_CATALOG: Record<IconKey, ReactNode> = {
    home: base(<>
        <path d="M3 10L10 3L17 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 9V16C5 16.55 5.45 17 6 17H8.5V12.5H11.5V17H14C14.55 17 15 16.55 15 16V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </>),
    dashboard: base(<>
        <rect x="3" y="3" width="6" height="7" rx="1" stroke="currentColor" strokeWidth={sw} />
        <rect x="11" y="3" width="6" height="4" rx="1" stroke="currentColor" strokeWidth={sw} />
        <rect x="3" y="12" width="6" height="5" rx="1" stroke="currentColor" strokeWidth={sw} />
        <rect x="11" y="9" width="6" height="8" rx="1" stroke="currentColor" strokeWidth={sw} />
    </>),
    chart: base(<>
        <path d="M3 17V3" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M3 17H17" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <rect x="6" y="10" width="2.5" height="5" stroke="currentColor" strokeWidth={sw} />
        <rect x="10" y="7" width="2.5" height="8" stroke="currentColor" strokeWidth={sw} />
        <rect x="14" y="4" width="2.5" height="11" stroke="currentColor" strokeWidth={sw} />
    </>),
    trend: base(<>
        <path d="M3 14L8 9L11 12L17 6" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 6H17V10" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </>),
    product: base(<>
        <rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" strokeWidth={sw} />
        <path d="M3 8H17" stroke="currentColor" strokeWidth={sw} />
        <path d="M8 8V17" stroke="currentColor" strokeWidth={sw} />
    </>),
    box: base(<>
        <path d="M3 6L10 3L17 6V14L10 17L3 14V6Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
        <path d="M3 6L10 9L17 6" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
        <path d="M10 9V17" stroke="currentColor" strokeWidth={sw} />
    </>),
    tag: base(<>
        <path d="M10 3H17V10L10 17L3 10L10 3Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
        <circle cx="13" cy="7" r="1" fill="currentColor" />
    </>),
    cart: base(<>
        <path d="M3 4H5L6.5 12H15L17 6H7" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7.5" cy="15.5" r="1.3" stroke="currentColor" strokeWidth={sw} />
        <circle cx="14" cy="15.5" r="1.3" stroke="currentColor" strokeWidth={sw} />
    </>),
    order: base(<>
        <rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth={sw} />
        <path d="M7 6H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M7 9.5H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M7 13H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>),
    document: base(<>
        <path d="M6 2H12L16 6V17C16 17.55 15.55 18 15 18H6C5.45 18 5 17.55 5 17V3C5 2.45 5.45 2 6 2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
        <path d="M12 2V6H16" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    clipboard: base(<>
        <rect x="5" y="4" width="10" height="14" rx="1.5" stroke="currentColor" strokeWidth={sw} />
        <rect x="7.5" y="2.5" width="5" height="3" rx="0.8" stroke="currentColor" strokeWidth={sw} />
        <path d="M8 10H12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M8 13H12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>),
    list: base(<>
        <path d="M7 5H17" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M7 10H17" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M7 15H17" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <circle cx="3.5" cy="5" r="1" fill="currentColor" />
        <circle cx="3.5" cy="10" r="1" fill="currentColor" />
        <circle cx="3.5" cy="15" r="1" fill="currentColor" />
    </>),
    wallet: base(<>
        <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth={sw} />
        <circle cx="13" cy="10.5" r="1" fill="currentColor" />
        <path d="M2 7.5H18" stroke="currentColor" strokeWidth={sw} />
    </>),
    coin: base(<>
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 6V14" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M8 8.5C8 7.67 8.67 7 9.5 7H11C11.83 7 12.5 7.67 12.5 8.5C12.5 9.33 11.83 10 11 10H9C8.17 10 7.5 10.67 7.5 11.5C7.5 12.33 8.17 13 9 13H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </>),
    card: base(<>
        <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth={sw} />
        <path d="M2 8H18" stroke="currentColor" strokeWidth={sw} />
        <path d="M5 12H9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>),
    dollar: base(<>
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 5V15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M12.5 7.5C12.5 6.67 11.83 6 11 6H9C8.17 6 7.5 6.67 7.5 7.5C7.5 8.33 8.17 9 9 9H11C11.83 9 12.5 9.67 12.5 10.5C12.5 11.33 11.83 12 11 12H8.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </>),
    charge: base(<>
        <rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 6V14" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M6 10H14" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    "plus-circle": base(<>
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 6.5V13.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M6.5 10H13.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    bolt: base(<>
        <path d="M11 2L4 11H9L9 18L16 9H11L11 2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    battery: base(<>
        <rect x="2" y="6" width="14" height="8" rx="1.5" stroke="currentColor" strokeWidth={sw} />
        <rect x="16.5" y="8.5" width="1.5" height="3" rx="0.5" fill="currentColor" />
        <rect x="4" y="8" width="7" height="4" rx="0.5" fill="currentColor" />
    </>),
    profile: base(<>
        <circle cx="10" cy="7" r="3.5" stroke="currentColor" strokeWidth={sw} />
        <path d="M3.5 17.5C3.5 14.46 6.46 12 10 12C13.54 12 16.5 14.46 16.5 17.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    user: base(<>
        <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth={sw} />
        <rect x="4" y="12" width="12" height="6" rx="3" stroke="currentColor" strokeWidth={sw} />
    </>),
    settings: base(<>
        <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 3V5M10 15V17M17 10H15M5 10H3M15 5L13.6 6.4M6.4 13.6L5 15M15 15L13.6 13.6M6.4 6.4L5 5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    cog: base(<>
        <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth={sw} />
        <path d="M10 2.5L10.8 4M10 17.5L9.2 16M17.5 10L16 10.8M2.5 10L4 9.2M15.3 4.7L14.2 5.8M5.8 14.2L4.7 15.3M15.3 15.3L14.2 14.2M5.8 5.8L4.7 4.7" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    bell: base(<>
        <path d="M5 15V10C5 7.24 7.24 5 10 5C12.76 5 15 7.24 15 10V15" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M3.5 15H16.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M8.5 17.5C8.5 18.33 9.17 19 10 19C10.83 19 11.5 18.33 11.5 17.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    star: base(<>
        <path d="M10 2L12.3 7L17.5 7.5L13.5 11L14.7 16.5L10 13.8L5.3 16.5L6.5 11L2.5 7.5L7.7 7L10 2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    heart: base(<>
        <path d="M10 16.5C10 16.5 3 12 3 7.5C3 5.56 4.56 4 6.5 4C7.87 4 9.06 4.78 10 6C10.94 4.78 12.13 4 13.5 4C15.44 4 17 5.56 17 7.5C17 12 10 16.5 10 16.5Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    shield: base(<>
        <path d="M10 2L16 4V10C16 13.5 13.5 16.5 10 18C6.5 16.5 4 13.5 4 10V4L10 2Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    folder: base(<>
        <path d="M3 5C3 4.45 3.45 4 4 4H8L10 6H16C16.55 6 17 6.45 17 7V15C17 15.55 16.55 16 16 16H4C3.45 16 3 15.55 3 15V5Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
    calendar: base(<>
        <rect x="3" y="4" width="14" height="13" rx="1.5" stroke="currentColor" strokeWidth={sw} />
        <path d="M3 8H17" stroke="currentColor" strokeWidth={sw} />
        <path d="M7 2V5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
        <path d="M13 2V5" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </>),
    experience: base(<>
        <path d="M10 2.5L12 7L17 7.5L13.5 10.8L14.5 15.5L10 13L5.5 15.5L6.5 10.8L3 7.5L8 7L10 2.5Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
    </>),
};

export const DEFAULT_ICON_BY_ITEM: Record<string, IconKey> = {
    dashboard: "home",
    products: "product",
    orders: "order",
    wallet: "wallet",
    charge: "charge",
    profile: "profile",
};

/** iconKey 로부터 아이콘 렌더. 없으면 fallback 아이콘 */
export function getIcon(iconKey: IconKey | string | undefined, fallback: IconKey = "dashboard"): ReactNode {
    if (iconKey && iconKey in ICON_CATALOG) return ICON_CATALOG[iconKey as IconKey];
    return ICON_CATALOG[fallback];
}

export const ALL_ICON_KEYS: IconKey[] = Object.keys(ICON_CATALOG) as IconKey[];
