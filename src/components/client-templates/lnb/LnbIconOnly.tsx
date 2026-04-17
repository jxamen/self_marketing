"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useNavGroups, useIsDistributor, handleLogout, useIsActiveHref } from "./lnb-shared";

export function LnbIconOnly({ open }: { open: boolean }) {
    const isActive = useIsActiveHref();
    const isDistributor = useIsDistributor();
    const NAV_GROUPS = useNavGroups();

    return (
        <aside
            className="fixed left-0 z-30 w-16 border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200"
            style={{
                top: "var(--layout-header-h, 3.5rem)",
                height: "calc(100vh - var(--layout-header-h, 3.5rem))",
                transform: open ? "translateX(0)" : "translateX(-100%)",
            }}
        >
            <nav className="flex h-full flex-col py-3">
                <div className="flex-1 space-y-1 px-2">
                    {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
                        const active = isActive(item.href);
                        return (
                            <Link key={item.href} href={item.href} title={item.label}
                                className={`group relative flex h-11 items-center justify-center rounded-lg transition-colors ${
                                    active ? "bg-sidebar-bg-active text-sidebar-fg-active"
                                        : "text-sidebar-fg hover:bg-sidebar-bg-hover hover:text-sidebar-fg-active"
                                }`}
                            >
                                {item.icon}
                                {/* 툴팁 */}
                                <span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md bg-heading px-2 py-1 text-[12px] text-background opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>

                <div className="mt-auto border-t border-sidebar-border px-2 pt-2">
                    {isDistributor && (
                        <a href="/distributor" title="관리자"
                            className="mb-1 flex h-11 items-center justify-center rounded-lg text-sidebar-fg hover:bg-sidebar-bg-hover">
                            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" /><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>
                        </a>
                    )}
                    <button onClick={handleLogout} title="로그아웃"
                        className="flex h-11 w-full items-center justify-center rounded-lg text-sidebar-fg hover:bg-sidebar-bg-hover">
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7M14 14L18 10L14 6M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                </div>
            </nav>
        </aside>
    );
}
