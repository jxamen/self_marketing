"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useNavGroups, useIsDistributor, handleLogout, useIsActiveHref } from "./lnb-shared";

export function LnbDark({ open }: { open: boolean }) {
    const isActive = useIsActiveHref();
    const isDistributor = useIsDistributor();
    const NAV_GROUPS = useNavGroups();

    return (
        <aside
            className="fixed left-0 z-30 border-r border-slate-800 bg-slate-900 text-slate-200 transition-transform duration-200"
            style={{
                top: "var(--layout-header-h, 3.5rem)",
                height: "calc(100vh - var(--layout-header-h, 3.5rem))",
                width: "var(--layout-sidebar-w, 14rem)",
                transform: open ? "translateX(0)" : "translateX(-100%)",
            }}
        >
            <nav className="flex h-full flex-col px-3 py-4">
                {NAV_GROUPS.map((group, gi) => (
                    <div key={gi} className={gi > 0 ? "mt-5" : ""}>
                        {group.title && <p className="mb-2 px-3 text-[12px] font-medium uppercase tracking-wide text-slate-500">{group.title}</p>}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <li key={item.href}>
                                        <Link href={item.href}
                                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors ${
                                                active ? "bg-slate-800 text-white font-semibold"
                                                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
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

                <div className="mt-auto border-t border-slate-800 pt-3">
                    {isDistributor && (
                        <a href="/distributor" className="flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-slate-400 hover:bg-slate-800/60 hover:text-slate-100">
                            <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.3" /><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>
                            관리자
                        </a>
                    )}
                    <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-slate-400 hover:bg-slate-800/60 hover:text-slate-100">
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7M14 14L18 10L14 6M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        로그아웃
                    </button>
                </div>
            </nav>
        </aside>
    );
}
