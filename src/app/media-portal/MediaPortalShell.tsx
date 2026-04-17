"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { loginRedirectPath } from "@/lib/utils/auth-redirect";
import type { MediaPortalMe } from "@/lib/services/media/media-portal.service";

function ReportIcon({ active }: { active?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="3" y="3" width="14" height="14" rx="2" fill={active ? "#dbeafe" : "#f1f5f9"} stroke="#3182f6" strokeWidth="1.3" />
            <path d="M6 14V10" stroke="#3182f6" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M10 14V7" stroke="#3182f6" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M14 14V11" stroke="#3182f6" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function ApiIcon({ active }: { active?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M7 5L3 10L7 15" stroke={active ? "#3182f6" : "#64748b"} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 5L17 10L13 15" stroke={active ? "#3182f6" : "#64748b"} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11 3L9 17" stroke={active ? "#3182f6" : "#64748b"} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

type NavItem = { label: string; href: string; icon: (props: { active?: boolean }) => React.ReactNode };

const navItems: NavItem[] = [
    { label: "참여/정산 리포트", href: "/media-portal/report", icon: ReportIcon },
    { label: "API 연동", href: "/media-portal/api-docs", icon: ApiIcon },
];

export function MediaPortalShell({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [authorized, setAuthorized] = useState(false);
    const [me, setMe] = useState<MediaPortalMe | null>(null);

    const fetchMe = useCallback(async () => {
        try {
            const res = await apiFetch("/api/v1/media-portal/me");
            const json = await res.json() as { data?: MediaPortalMe };
            if (json.data) setMe(json.data);
        } catch { /* skip */ }
    }, []);

    useEffect(() => {
        if (pathname === "/media-portal/login") return;
        const token = localStorage.getItem("accessToken");
        if (!token) {
            router.replace(loginRedirectPath("/media-portal/login"));
            return;
        }
        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            if (payload.role !== "media_user") {
                router.replace(loginRedirectPath("/media-portal/login"));
                return;
            }
        } catch {
            router.replace(loginRedirectPath("/media-portal/login"));
            return;
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAuthorized(true);
        fetchMe();
    }, [pathname, router, fetchMe]);

    if (pathname === "/media-portal/login") {
        return <>{children}</>;
    }

    if (!authorized) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background px-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSidebarOpen((v) => !v)}
                        className="rounded-lg p-2 text-foreground-secondary hover:bg-background-secondary"
                        aria-label="사이드바 토글"
                    >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M4 5h12" /><path d="M4 10h12" /><path d="M4 15h12" />
                        </svg>
                    </button>
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <rect width="28" height="28" rx="8" fill="#3182f6" />
                        <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="14" cy="14" r="2" fill="white" />
                    </svg>
                    <span className="text-[15px] font-semibold text-heading">{me?.name ?? "매체 포탈"}</span>
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[12px] font-medium text-primary">매체사</span>
                    {me && (
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            me.status === "active" ? "bg-success/10 text-success" : "bg-muted/20 text-muted"
                        }`}>
                            {me.status === "active" ? "활성" : me.status === "suspended" ? "정지" : "비활성"}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => {
                            localStorage.clear();
                            router.push("/media-portal/login");
                        }}
                        className="rounded-lg border border-border px-3 py-1.5 text-[13px] text-foreground-secondary hover:bg-background-secondary"
                    >
                        로그아웃
                    </button>
                </div>
            </header>

            <div className="flex pt-14">
                <aside
                    className="fixed left-0 top-14 z-40 flex h-[calc(100vh-3.5rem)] w-56 flex-col border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200"
                    style={{ transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)" }}
                >
                    <nav className="flex-1 overflow-y-auto px-3 py-3 pb-4">
                        <ul className="space-y-0.5">
                            {navItems.map((item) => {
                                const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
                                const Icon = item.icon;
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors duration-150 ${
                                                isActive
                                                    ? "bg-sidebar-bg-active text-sidebar-fg-active font-semibold"
                                                    : "text-sidebar-fg hover:bg-sidebar-bg-hover hover:text-sidebar-fg-active"
                                            }`}
                                        >
                                            <span className="flex-shrink-0"><Icon active={isActive} /></span>
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="border-t border-sidebar-border px-4 py-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground">
                                M
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-[13px] font-medium text-heading">{me?.name ?? "매체"}</p>
                                <p className="truncate text-[11px] text-muted">code: {me?.code ?? "-"}</p>
                            </div>
                        </div>
                    </div>
                </aside>

                <main
                    className="min-w-0 flex-1 overflow-hidden p-6 transition-[margin] duration-200"
                    style={{ marginLeft: sidebarOpen ? "14rem" : 0 }}
                >
                    <div className="mx-auto w-full max-w-[1440px]">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
