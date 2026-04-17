"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { resolveMenuConfig } from "@/lib/client-menu-config";
import { getIcon } from "@/lib/client-menu-icons";
import { useAliasPath } from "@/lib/contexts/AliasMapContext";

/* ─── 아이콘 ─── */

export function HomeIcon({ active }: { active?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 10L10 3L17 10" stroke={active ? "currentColor" : "#8b95a1"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 9V16C5 16.55 5.45 17 6 17H8.5V12.5H11.5V17H14C14.55 17 15 16.55 15 16V9" stroke={active ? "currentColor" : "#8b95a1"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export function ProductIcon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" strokeWidth="1.3" /><path d="M3 8H17" stroke="currentColor" strokeWidth="1.3" /><path d="M8 8V17" stroke="currentColor" strokeWidth="1.3" /></svg>;
}
export function OrderIcon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M7 6H13M7 9.5H13M7 13H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>;
}
export function WalletIcon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" /><circle cx="13" cy="10.5" r="1" fill="currentColor" /><path d="M2 7.5H18" stroke="currentColor" strokeWidth="1.3" /></svg>;
}
export function ChargeIcon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" strokeWidth="1.3" /><path d="M10 6V14M6 10H14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>;
}
export function ProfileIcon() {
    return <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.3" /><path d="M3.5 17.5C3.5 14.46 6.46 12 10 12C13.54 12 16.5 14.46 16.5 17.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>;
}

/* ─── 공통 네비게이션 ─── */

export type NavItem = { label: string; href: string; icon: React.ReactNode };
export type NavGroup = { title?: string; items: NavItem[] };

const ITEM_HREF: Record<string, string> = {
    dashboard: "/dashboard",
    products: "/products",
    orders: "/orders",
    wallet: "/wallet",
    charge: "/charge",
    profile: "/profile",
    notices: "/notices",
    faqs: "/faqs",
};

const DEFAULT_ICON_FALLBACK: Record<string, string> = {
    dashboard: "home",
    products: "product",
    orders: "order",
    wallet: "wallet",
    charge: "charge",
    profile: "profile",
    notices: "bell",
    faqs: "document",
};

/** 총판 themeJson 의 menuConfig 를 NavGroup[] 로 변환
 *  enabled=false 인 그룹은 헤더를 숨기고 직전 그룹에 병합 — 플랫하게 이어져 표시됨 */
export function useNavGroups(): NavGroup[] {
    const distributor = useDistributor();
    return useMemo(() => {
        const config = resolveMenuConfig(distributor.themeJson);
        const sortedGroups = [...config.groups].sort((a, b) => a.order - b.order);
        const merged: NavGroup[] = [];
        for (const g of sortedGroups) {
            const items = [...g.items]
                .sort((a, b) => a.order - b.order)
                .flatMap((item) => {
                    if (item.visible === false) return [];
                    const href = ITEM_HREF[item.key];
                    if (!href) return [];
                    const fallbackIcon = DEFAULT_ICON_FALLBACK[item.key] ?? "dashboard";
                    return [{ label: item.label, href, icon: getIcon(item.iconKey, fallbackIcon as never) }];
                });
            if (items.length === 0) continue;
            if (!g.enabled && merged.length > 0) {
                merged[merged.length - 1].items.push(...items);
            } else {
                merged.push({ title: g.enabled ? (g.title || undefined) : undefined, items });
            }
        }
        return merged;
    }, [distributor.themeJson]);
}

export function useIsDistributor() {
    const [isDistributor, setIsDistributor] = useState(false);
    useEffect(() => {
        try {
            const token = localStorage.getItem("accessToken");
            if (token) {
                const payload = JSON.parse(atob(token.split(".")[1]));
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setIsDistributor(payload.role === "ds_admin");
            }
        } catch { setIsDistributor(false); }
    }, []);
    return isDistributor;
}

/**
 * canonical href 를 받아 현재 pathname 과 비교하여 active 인지 판정.
 * URL alias 가 적용된 경우(예: /products → /shop)에도 정확히 매칭되도록
 * canonical / "/client" + canonical / alias 경로 모두 비교.
 */
export function useIsActiveHref() {
    const pathname = usePathname();
    const toAlias = useAliasPath();
    return useCallback(
        (canonicalHref: string): boolean => {
            const aliasHref = toAlias(canonicalHref);
            const candidates = Array.from(
                new Set([canonicalHref, aliasHref, "/client" + canonicalHref]),
            );
            if (canonicalHref === "/dashboard") {
                if (pathname === "/") return true;
                return candidates.some((c) => pathname === c);
            }
            return candidates.some((c) => pathname === c || pathname.startsWith(c + "/"));
        },
        [pathname, toAlias],
    );
}

export function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("permissionsJson");
    window.location.href = "/login";
}
