"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useNavGroups, useIsDistributor, handleLogout, useIsActiveHref } from "./lnb-shared";

export function LnbFloating({ open }: { open: boolean }) {
    const isActive = useIsActiveHref();
    const isDistributor = useIsDistributor();
    const NAV_GROUPS = useNavGroups();

    return (
        <aside
            className="fixed left-0 z-30 p-3 transition-transform duration-200"
            style={{
                top: "var(--layout-header-h, 3.5rem)",
                height: "calc(100vh - var(--layout-header-h, 3.5rem))",
                width: "var(--layout-sidebar-w, 14rem)",
                transform: open ? "translateX(0)" : "translateX(-100%)",
            }}
        >
            <div className="flex h-full flex-col rounded-2xl border border-border bg-background shadow-lg shadow-primary/5">
                <nav className="flex-1 overflow-y-auto px-3 py-4">
                    {NAV_GROUPS.map((group, gi) => (
                        <div key={gi} className={gi > 0 ? "mt-4" : ""}>
                            {group.title && <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-wide text-muted">{group.title}</p>}
                            <ul className="space-y-0.5">
                                {group.items.map((item) => {
                                    const active = isActive(item.href);
                                    return (
                                        <li key={item.href}>
                                            <Link href={item.href}
                                                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-all ${
                                                    active ? "bg-primary text-primary-foreground font-semibold shadow-sm shadow-primary/20"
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
                </nav>

                <div className="border-t border-border p-3">
                    {isDistributor && (
                        <a href="/distributor" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-foreground-secondary hover:bg-background-secondary">
                            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" /><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>
                            관리자
                        </a>
                    )}
                    <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-foreground-secondary hover:bg-background-secondary">
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7M14 14L18 10L14 6M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        로그아웃
                    </button>
                </div>
            </div>
        </aside>
    );
}
