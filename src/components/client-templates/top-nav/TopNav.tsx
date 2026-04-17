"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useNavGroups, useIsActiveHref } from "@/components/client-templates/lnb/lnb-shared";
import type { MenuTopAlign, MenuTopPosition } from "@/lib/templates/useClientTemplates";

/**
 * 상단 가로 메뉴 바.
 * - position="below"  : 헤더 아래 고정 (sticky)
 * - position="header" : 헤더 영역에 오버레이 (fixed, top:0, height=헤더 높이)
 * - align: left/center/right — 메뉴 아이템의 가로 정렬
 */
export function TopNav({ position, align }: { position: MenuTopPosition; align: MenuTopAlign }) {
    const isActive = useIsActiveHref();
    const navGroups = useNavGroups();
    const flat = navGroups.flatMap((g) => g.items);

    if (flat.length === 0) return null;

    const justifyClass =
        align === "left" ? "justify-start" :
        align === "right" ? "justify-end" :
        "justify-center";

    if (position === "header") {
        // 헤더 내부 오버레이: 헤더와 동일 높이, pointer-events-none 래퍼 + 실제 nav 만 클릭 가능
        return (
            <div
                className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center px-4"
                style={{ height: "var(--layout-header-h, 3.5rem)" }}
            >
                <div className={`flex w-full items-center ${justifyClass}`}>
                    <nav className="pointer-events-auto flex items-center gap-1">
                        {flat.map((item) => {
                            const active = isActive(item.href);
                            // 헤더 배경색(라이트/컬러/다크)과 상관없이 대비가 확보되도록
                            // currentColor 기반 active 표시 사용
                            return (
                                <Link key={item.href} href={item.href}
                                    className={`inline-flex flex-shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-[14px] text-header-fg transition-all ${
                                        active
                                            ? "font-bold"
                                            : "opacity-60 hover:opacity-100"
                                    }`}
                                    style={active ? { boxShadow: "inset 0 -2px 0 0 currentColor" } : undefined}
                                >
                                    <span className="flex-shrink-0">{item.icon}</span>
                                    <span className="whitespace-nowrap">{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            </div>
        );
    }

    // below: 헤더 아래 가로 바
    return (
        <nav
            className="sticky z-20 border-b border-border bg-background"
            style={{ top: "var(--layout-header-h, 3.5rem)" }}
        >
            <div className={`flex items-center gap-1 overflow-x-auto px-4 py-2 ${justifyClass}`}>
                {flat.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link key={item.href} href={item.href}
                            className={`inline-flex flex-shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[14px] transition-colors ${
                                active
                                    ? "bg-primary/10 text-primary font-semibold"
                                    : "text-foreground-secondary hover:bg-background-secondary hover:text-heading"
                            }`}
                        >
                            <span className="flex-shrink-0">{item.icon}</span>
                            <span className="whitespace-nowrap">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}

