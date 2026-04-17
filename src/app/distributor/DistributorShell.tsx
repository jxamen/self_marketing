"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { apiFetch } from "@/lib/utils/api-client";
import { loginRedirectPath } from "@/lib/utils/auth-redirect";

/* ─── 아이콘 (HQ 어드민과 동일 — currentColor 패턴) ─── */

function HomeIcon({ active }: { active?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-primary">
            <path d="M3 8.5L10 3L17 8.5V16C17 16.55 16.55 17 16 17H4C3.45 17 3 16.55 3 16V8.5Z" fill="currentColor" fillOpacity={active ? "1" : "0.18"} stroke="currentColor" strokeWidth="1.3" />
            <path d="M7.5 17V11.5H12.5V17" fill="white" stroke="currentColor" strokeWidth="1.3" />
        </svg>
    );
}

function ProductIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-amber">
            <path d="M3 7L10 3L17 7V14L10 18L3 14V7Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M10 10.5V18" stroke="currentColor" strokeWidth="1" />
            <path d="M10 10.5L17 7" stroke="currentColor" strokeWidth="1" />
            <path d="M10 10.5L3 7" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function OrderIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-green">
            <rect x="3.5" y="2.5" width="13" height="15" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 7H13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M7 10H13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M7 13H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function MemberIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-sky">
            <circle cx="10" cy="7" r="3.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3 17.5C3 14.19 5.69 11.5 9 11.5H11C14.31 11.5 17 14.19 17 17.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function WalletIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-teal">
            <rect x="2" y="4" width="16" height="13" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <rect x="12" y="8.5" width="6" height="4" rx="1" fill="white" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="14.5" cy="10.5" r="1" fill="currentColor" />
        </svg>
    );
}

function ChargeIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-teal">
            <rect x="2" y="4.5" width="16" height="11" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M2 8.5H18" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5.5 12.5H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function SettingIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-gray">
            <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M10 2.5V4.5M10 15.5V17.5M17.5 10H15.5M4.5 10H2.5M15.3 4.7L13.9 6.1M6.1 13.9L4.7 15.3M15.3 15.3L13.9 13.9M6.1 6.1L4.7 4.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function NoticeIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-orange">
            <path d="M3 6L11 3V15L3 12V6Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M11 5L17 6V12L11 13" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M5 12V16" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function FaqIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-green">
            <circle cx="10" cy="10" r="7" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M8 8C8 6.9 8.9 6 10 6C11.1 6 12 6.9 12 8C12 9 10 9.5 10 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="10" cy="13.5" r="0.8" fill="currentColor" />
        </svg>
    );
}

/* ─── 네비게이션 ─── */

type NavItem = { label: string; href: string; icon: React.ReactNode };
type NavGroup = { title?: string; items: NavItem[] };

const navGroups: NavGroup[] = [
    {
        items: [
            { label: "홈", href: "/distributor/dashboard", icon: <HomeIcon /> },
        ],
    },
    {
        title: "서비스 관리",
        items: [
            { label: "상품 관리", href: "/distributor/products", icon: <ProductIcon /> },
            { label: "주문 관리", href: "/distributor/orders", icon: <OrderIcon /> },
        ],
    },
    {
        title: "사용자 관리",
        items: [
            { label: "회원 관리", href: "/distributor/members", icon: <MemberIcon /> },
        ],
    },
    {
        title: "재무",
        items: [
            { label: "포인트 관리", href: "/distributor/wallet", icon: <WalletIcon /> },
            { label: "충전 관리", href: "/distributor/charge", icon: <ChargeIcon /> },
        ],
    },
    {
        title: "고객지원",
        items: [
            { label: "공지사항 관리", href: "/distributor/notices", icon: <NoticeIcon /> },
            { label: "FAQ 관리", href: "/distributor/faqs", icon: <FaqIcon /> },
        ],
    },
    {
        title: "설정",
        items: [
            { label: "내 정보", href: "/distributor/profile", icon: <SettingIcon /> },
        ],
    },
];

export function DistributorShell({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const distributor = useDistributor();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [authorized, setAuthorized] = useState(false);
    const [balance, setBalance] = useState<number | null>(null);

    const fetchBalance = useCallback(async () => {
        try {
            const res = await apiFetch("/api/v1/distributor/balance");
            const json = await res.json() as { data?: { available: number } };
            if (json.data) setBalance(json.data.available);
        } catch { /* skip */ }
    }, []);

    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        if (!token) {
            router.replace(loginRedirectPath("/distributor/login"));
            return;
        }
        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            if (payload.role !== "ds_admin") {
                router.replace(loginRedirectPath("/distributor/login"));
                return;
            }
        } catch {
            router.replace(loginRedirectPath("/distributor/login"));
            return;
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAuthorized(true);
        fetchBalance();
    }, [router, fetchBalance]);

    // 로그인 페이지는 쉘 없이 렌더
    if (pathname === "/distributor/login") {
        return <>{children}</>;
    }

    if (!authorized) {
        return <div className="flex min-h-screen items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    }

    return (
        <div className="min-h-screen bg-background">
            {/* 헤더 — HQ 어드민과 동일한 스타일 */}
            <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background px-4">
                <div className="flex items-center gap-3">
                    <button onClick={() => setSidebarOpen((v) => !v)} className="rounded-lg p-2 text-foreground-secondary hover:bg-background-secondary">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M4 5h12" /><path d="M4 10h12" /><path d="M4 15h12" />
                        </svg>
                    </button>
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-primary">
                        <rect width="28" height="28" rx="8" fill="currentColor" />
                        <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="14" cy="14" r="2" fill="white" />
                    </svg>
                    <span className="text-[15px] font-semibold text-heading">{distributor.name}</span>
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[12px] font-medium text-primary">총판 관리자</span>
                </div>
                <div className="flex items-center gap-3">
                    <Link
                        href="/distributor/wallet"
                        className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-[14px] font-medium text-primary hover:bg-primary/15"
                    >
                        <span className="tabular-nums">
                            {balance !== null ? `${balance.toLocaleString()}P` : "-"}
                        </span>
                    </Link>
                    <button onClick={() => { localStorage.clear(); router.push("/distributor/login"); }}
                        className="rounded-lg border border-border px-3 py-1.5 text-[13px] text-foreground-secondary hover:bg-background-secondary">
                        로그아웃
                    </button>
                </div>
            </header>

            <div className="flex pt-14">
                {/* 사이드바 — HQ 어드민과 동일한 스타일 */}
                <aside
                    className="fixed left-0 top-14 z-40 flex h-[calc(100vh-3.5rem)] w-56 flex-col border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200"
                    style={{ transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)" }}
                >
                    <nav className="flex-1 overflow-y-auto px-3 py-3 pb-4">
                        {navGroups.map((group, gi) => (
                            <div key={group.title ?? `group-${gi}`} className={gi > 0 ? "mt-5" : ""}>
                                {group.title && (
                                    <p className="mb-2 px-3 text-[12px] font-medium text-sidebar-heading">
                                        {group.title}
                                    </p>
                                )}
                                <ul className="space-y-0.5">
                                    {group.items.map((item) => {
                                        const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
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
                                                    <span className="flex-shrink-0">
                                                        {item.href === "/distributor/dashboard" ? <HomeIcon active={isActive} /> : item.icon}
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

                    {/* 하단 */}
                    <div className="border-t border-sidebar-border px-4 py-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground">
                                D
                            </div>
                            <div>
                                <p className="text-[13px] font-medium text-heading">{distributor.name}</p>
                                <p className="text-[11px] text-muted">총판 관리자</p>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* 메인 */}
                <main className="min-w-0 flex-1 overflow-hidden p-6 transition-[margin] duration-200"
                    style={{ marginLeft: sidebarOpen ? "14rem" : 0 }}>
                    <div className="mx-auto w-full max-w-[1440px]">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
