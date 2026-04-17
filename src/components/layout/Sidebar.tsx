"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "./SidebarContext";

type NavItem = {
    label: string;
    href: string;
    icon: React.ReactNode;
};

type NavGroup = {
    title?: string;
    items: NavItem[];
};

/* ─── 컬러 아이콘 (토스 스타일 — 연한 배경 + 진한 선, currentColor 패턴 — className 으로 색상 제어) ─── */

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

function RankingIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-green">
            <rect x="2.5" y="11" width="4" height="7" rx="1" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1" />
            <rect x="8" y="6" width="4" height="12" rx="1" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1" />
            <rect x="13.5" y="8.5" width="4" height="9.5" rx="1" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function MemberIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-sky">
            <circle cx="10" cy="7" r="3.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3.5 17.5C3.5 14.19 6.19 11.5 9.5 11.5H10.5C13.81 11.5 16.5 14.19 16.5 17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

function ReviewerIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-orange">
            <circle cx="10" cy="6.5" r="3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M4 17C4 14.24 6.24 12 9 12H11C13.76 12 16 14.24 16 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M14.5 4L16 5.5L19 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function DistributorIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-purple">
            <rect x="2.5" y="6.5" width="15" height="11" rx="1.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M6.5 6.5V4.5C6.5 3.4 7.4 2.5 8.5 2.5H11.5C12.6 2.5 13.5 3.4 13.5 4.5V6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="10" cy="11" r="1.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M2.5 13C6 15 8 15.5 10 15.5C12 15.5 14 15 17.5 13" stroke="currentColor" strokeWidth="1" />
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

function SettlementIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-indigo">
            <rect x="3" y="2.5" width="14" height="15" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 6.5H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M7 9.5H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M7 12.5H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="13" cy="12.5" r="1" fill="currentColor" />
        </svg>
    );
}

function MediaIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-red">
            <circle cx="10" cy="10" r="7" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3 10H17" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="10" cy="10" rx="3" ry="7" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function NotificationIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-amber">
            <path d="M14.5 8C14.5 5.24 12.26 3 9.5 3C6.74 3 4.5 5.24 4.5 8C4.5 13 2.5 14.5 2.5 14.5H16.5C16.5 14.5 14.5 13 14.5 8Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 16.5C8 17.33 8.67 18 9.5 18C10.33 18 11 17.33 11 16.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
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

function StaffIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-sky">
            <circle cx="7.5" cy="6" r="3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M2 17C2 14.24 4.24 12 7 12H8C10.76 12 13 14.24 13 17" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="14.5" cy="7.5" r="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M14.5 12C16.43 12 18 13.57 18 15.5V17" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M15 3L17 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M17 3L15 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function AuditIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-gray">
            <rect x="3" y="2" width="14" height="16" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 6H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M7 9H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M7 12H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M7 15H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-accent-gray">
            <circle cx="10" cy="10" r="3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2.5" />
        </svg>
    );
}

/* ─── 네비게이션 그룹 ─── */

const navGroups: NavGroup[] = [
    {
        items: [
            { label: "홈", href: "/dashboard", icon: <HomeIcon /> },
        ],
    },
    {
        title: "서비스 관리",
        items: [
            { label: "상품 관리", href: "/products", icon: <ProductIcon /> },
            { label: "주문 관리", href: "/orders", icon: <OrderIcon /> },
            { label: "매체 관리", href: "/media", icon: <MediaIcon /> },
            { label: "미션 페이지", href: "/mission-pages", icon: <ProductIcon /> },
        ],
    },
    {
        title: "랭킹 관리",
        items: [
            { label: "플레이스 랭킹", href: "/ranking/place", icon: <RankingIcon /> },
            { label: "쇼핑 랭킹", href: "/ranking/shop", icon: <RankingIcon /> },
        ],
    },
    {
        title: "사용자 관리",
        items: [
            { label: "회원 관리", href: "/members", icon: <MemberIcon /> },
            { label: "리뷰어 관리", href: "/reviewers", icon: <ReviewerIcon /> },
            { label: "총판 관리", href: "/distributors", icon: <DistributorIcon /> },
        ],
    },
    {
        title: "재무",
        items: [
            { label: "포인트/지갑", href: "/wallet", icon: <WalletIcon /> },
            { label: "충전 관리", href: "/charge", icon: <ChargeIcon /> },
            { label: "정산 관리", href: "/settlement", icon: <SettlementIcon /> },
        ],
    },
    {
        title: "운영",
        items: [
            { label: "알림 관리", href: "/notifications", icon: <NotificationIcon /> },
            { label: "공지사항", href: "/notices", icon: <NoticeIcon /> },
            { label: "FAQ", href: "/faqs", icon: <FaqIcon /> },
            { label: "직원 관리", href: "/staff", icon: <StaffIcon /> },
            { label: "감사 로그", href: "/audit-logs", icon: <AuditIcon /> },
            { label: "설정", href: "/settings", icon: <SettingsIcon /> },
        ],
    },
];

export function Sidebar() {
    const pathname = usePathname();
    const { open } = useSidebar();

    // 메뉴 권한 필터링
    const [accessibleMenus, setAccessibleMenus] = useState<Set<string> | null>(null);

    useEffect(() => {
        const role = localStorage.getItem("userRole");
        const permsJson = localStorage.getItem("permissionsJson");
        if (role) {
            import("@/lib/utils/permissions").then(({ getAccessibleMenus }) => {
                setAccessibleMenus(getAccessibleMenus(role, permsJson || null));
            });
        }
    }, []);

    return (
        <aside
            className="fixed left-0 top-14 z-40 flex h-[calc(100vh-3.5rem)] w-56 flex-col border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200"
            style={{ transform: open ? "translateX(0)" : "translateX(-100%)" }}
        >
            {/* 네비게이션 */}
            <nav className="flex-1 overflow-y-auto px-3 py-3 pb-4">
                {navGroups.map((group, gi) => {
                    const filteredItems = accessibleMenus
                        ? group.items.filter((item) => {
                            const key = item.href.replace(/^\//, "");
                            return accessibleMenus.has(key);
                        })
                        : group.items;
                    if (filteredItems.length === 0) return null;
                    return (
                    <div key={group.title ?? `group-${gi}`} className={gi > 0 ? "mt-5" : ""}>
                        {group.title && (
                            <p className="mb-2 px-3 text-[12px] font-medium text-sidebar-heading">
                                {group.title}
                            </p>
                        )}
                        <ul className="space-y-0.5">
                            {filteredItems.map((item) => {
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
                                                {item.href === "/dashboard" ? <HomeIcon active={isActive} /> : item.icon}
                                            </span>
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                    );
                })}
            </nav>

            {/* 하단 */}
            <div className="border-t border-sidebar-border px-4 py-3">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground">
                        A
                    </div>
                    <div>
                        <p className="text-[13px] font-medium text-heading">관리자</p>
                        <p className="text-[11px] text-muted">HQ · Phase 1</p>
                    </div>
                </div>
            </div>
        </aside>
    );
}
