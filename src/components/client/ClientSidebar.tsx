"use client";

import { useState, useEffect, useMemo } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { resolveMenuConfig } from "@/lib/client-menu-config";
import { getIcon } from "@/lib/client-menu-icons";
import { useIsActiveHref } from "@/components/client-templates/lnb/lnb-shared";

/* ─── 네비게이션 ─── */

type NavItem = { label: string; href: string; icon: React.ReactNode };
type NavGroup = { title?: string; items: NavItem[] };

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

export function ClientSidebar({ open }: { open: boolean }) {
    const isActive = useIsActiveHref();
    const distributor = useDistributor();
    const [isDistributor, setIsDistributor] = useState(false);

    useEffect(() => {
        try {
            const token = localStorage.getItem("accessToken");
            if (token) {
                const payload = JSON.parse(atob(token.split(".")[1]));
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setIsDistributor(payload.role === "ds_admin");
            }
        } catch {
            setIsDistributor(false);
        }
    }, []);

    const navGroups: NavGroup[] = useMemo(() => {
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
            // enabled=false: 그룹 헤더 없이 직전 그룹에 병합 (앞이 없으면 단독 그룹, 타이틀 없음)
            if (!g.enabled && merged.length > 0) {
                merged[merged.length - 1].items.push(...items);
            } else {
                merged.push({ title: g.enabled ? (g.title || undefined) : undefined, items });
            }
        }
        return merged;
    }, [distributor.themeJson]);

    return (
        <aside
            className="fixed left-0 z-30 border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200"
            style={{
                top: "var(--layout-header-h, 3.5rem)",
                height: "calc(100vh - var(--layout-header-h, 3.5rem))",
                width: "var(--layout-sidebar-w, 14rem)",
                transform: open ? "translateX(0)" : "translateX(-100%)",
            }}
        >
            <nav className="flex h-full flex-col px-3 py-4">
                {navGroups.map((group, gi) => (
                    <div key={gi} className={gi > 0 ? "mt-5" : ""}>
                        {group.title && (
                            <p className="mb-2 px-3 text-[12px] font-medium text-sidebar-heading">
                                {group.title}
                            </p>
                        )}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = isActive(item.href);

                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors duration-150 ${
                                                active
                                                    ? "bg-sidebar-bg-active text-sidebar-fg-active font-semibold"
                                                    : "text-sidebar-fg hover:bg-sidebar-bg-hover hover:text-sidebar-fg-active"
                                            }`}
                                        >
                                            <span className="flex-shrink-0">
                                                {item.icon}
                                            </span>
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}

                {/* 하단 */}
                <div className="mt-auto border-t border-sidebar-border pt-3">
                    {isDistributor && (
                        <a href="/distributor" className="flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-sidebar-fg transition-colors hover:bg-sidebar-bg-hover hover:text-sidebar-fg-active">
                            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" /><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>
                            관리자
                        </a>
                    )}
                    <button
                        onClick={() => {
                            localStorage.removeItem("accessToken");
                            localStorage.removeItem("refreshToken");
                            localStorage.removeItem("userRole");
                            localStorage.removeItem("permissionsJson");
                            window.location.href = "/login";
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-sidebar-fg transition-colors hover:bg-sidebar-bg-hover hover:text-sidebar-fg-active"
                    >
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><path d="M14 14L18 10L14 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                        로그아웃
                    </button>
                </div>
            </nav>
        </aside>
    );
}
