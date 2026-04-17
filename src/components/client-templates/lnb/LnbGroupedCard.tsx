"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useNavGroups, useIsDistributor, handleLogout, useIsActiveHref } from "./lnb-shared";

export function LnbGroupedCard({ open }: { open: boolean }) {
    const isActive = useIsActiveHref();
    const isDistributor = useIsDistributor();
    const NAV_GROUPS = useNavGroups();

    return (
        <aside
            className="fixed left-0 z-30 overflow-y-auto border-r border-sidebar-border bg-background-secondary transition-transform duration-200"
            style={{
                top: "var(--layout-header-h, 3.5rem)",
                height: "calc(100vh - var(--layout-header-h, 3.5rem))",
                width: "var(--layout-sidebar-w, 14rem)",
                transform: open ? "translateX(0)" : "translateX(-100%)",
            }}
        >
            <nav className="flex h-full flex-col px-3 py-4">
                {NAV_GROUPS.map((group, gi) => (
                    <div key={gi} className={`${gi > 0 ? "mt-3" : ""} rounded-xl border border-border bg-background p-2 shadow-sm`}>
                        {group.title && (
                            <p className="mb-1.5 px-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                                {group.title}
                            </p>
                        )}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <li key={item.href}>
                                        <Link href={item.href}
                                            className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] transition-colors ${
                                                active ? "bg-primary/10 text-primary font-semibold"
                                                    : "text-foreground hover:bg-background-secondary"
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

                <div className="mt-auto rounded-xl border border-border bg-background p-2">
                    {isDistributor && (
                        <a href="/distributor" className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] text-foreground hover:bg-background-secondary">
                            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" /><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>
                            관리자
                        </a>
                    )}
                    <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] text-foreground hover:bg-background-secondary">
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7M14 14L18 10L14 6M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        로그아웃
                    </button>
                </div>
            </nav>
        </aside>
    );
}
