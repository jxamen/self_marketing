"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ClientSidebar } from "@/components/client/ClientSidebar";
import { ClientHeader } from "@/components/client/ClientHeader";
import { ClientThemeHead } from "@/components/client/ClientThemeHead";
import { HeaderCentered } from "@/components/client-templates/header/HeaderCentered";
import { HeaderBrandSolid } from "@/components/client-templates/header/HeaderBrandSolid";
import { HeaderGradient } from "@/components/client-templates/header/HeaderGradient";
import { HeaderGlass } from "@/components/client-templates/header/HeaderGlass";
import { HeaderCompact } from "@/components/client-templates/header/HeaderCompact";
import { LnbIconOnly } from "@/components/client-templates/lnb/LnbIconOnly";
import { LnbGroupedCard } from "@/components/client-templates/lnb/LnbGroupedCard";
import { LnbDark } from "@/components/client-templates/lnb/LnbDark";
import { LnbFloating } from "@/components/client-templates/lnb/LnbFloating";
import { LnbMinimal } from "@/components/client-templates/lnb/LnbMinimal";
import { ClientFooter } from "@/components/client-templates/footer/ClientFooter";
import { TopNav } from "@/components/client-templates/top-nav/TopNav";
import { PointsWidget, UserWidget } from "@/components/client-templates/widgets/HeaderWidgets";
import { useClientTemplates, useMenuConfig, useHeaderWidgetsConfig } from "@/lib/templates/useClientTemplates";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";

// 미들웨어 rewrite 시 usePathname()은 원래 URL을 반환하므로 둘 다 필요
const PUBLIC_PATHS = ["/client/login", "/client/signup", "/login", "/signup"];

function getLoginUrl() {
    // 브라우저 URL에 /client/ 가 있으면 내부 접근, 없으면 미들웨어 rewrite
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/client/")) {
        return "/login";
    }
    return "/client/login";
}

export function ClientShell({ children }: { children: ReactNode }) {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [authorized, setAuthorized] = useState(false);
    const router = useRouter();
    const pathname = usePathname();
    const templates = useClientTemplates();
    const menuCfg = useMenuConfig();
    const widgets = useHeaderWidgetsConfig();
    const lnbWidth = templates.lnb === "icon-only" ? "4rem" : "var(--layout-sidebar-w, 14rem)";
    const useLnb = menuCfg.placement === "lnb";
    const showMenuToggle = useLnb || isMobile; // 모바일은 상단 네비여도 햄버거 노출

    // 반응형: lg(1024px) 미만은 LNB 오버레이 + 기본 닫힘
    useEffect(() => {
        if (typeof window === "undefined") return;
        const mql = window.matchMedia("(max-width: 1023px)");
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsMobile(mql.matches);
        setSidebarOpen(!mql.matches);
        const onChange = (e: MediaQueryListEvent) => {
            setIsMobile(e.matches);
            setSidebarOpen(!e.matches);
        };
        mql.addEventListener("change", onChange);
        return () => mql.removeEventListener("change", onChange);
    }, []);

    // 모바일에서 라우트 변경 시 사이드바 자동 닫기
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isMobile) setSidebarOpen(false);
    }, [pathname, isMobile]);
    const lnbHasPoints = widgets.points.show && widgets.points.position === "lnb";
    const lnbHasUser = widgets.user.show && widgets.user.position === "lnb";
    const footerHasPoints = widgets.points.show && widgets.points.position === "footer";
    const footerHasUser = widgets.user.show && widgets.user.position === "footer";

    const isPublic = PUBLIC_PATHS.includes(pathname);

    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        const isRewritten = typeof window !== "undefined" && !window.location.pathname.startsWith("/client/");
        const dashboardUrl = isRewritten ? "/dashboard" : "/client/dashboard";

        // 로그인 페이지인데 이미 로그인 상태면 대시보드로
        if (isPublic && token) {
            try {
                const payload = JSON.parse(atob(token.split(".")[1]));
                if (payload.exp && payload.exp > Math.floor(Date.now() / 1000)) {
                    window.location.href = dashboardUrl;
                    return;
                }
            } catch { /* 토큰 파싱 실패 → 로그인 페이지 유지 */ }
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isPublic) { setAuthorized(true); return; }

        const loginUrl = getLoginUrl();
        if (!token) { window.location.href = loginUrl; return; }

        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
                localStorage.removeItem("accessToken");
                localStorage.removeItem("refreshToken");
                window.location.href = loginUrl;
                return;
            }
        } catch {
            localStorage.removeItem("accessToken");
            window.location.href = loginUrl;
            return;
        }

        setAuthorized(true);
    }, [router, isPublic, pathname]);

    if (!authorized) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <ClientThemeHead />
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    // 로그인/가입 페이지는 사이드바/헤더 없이 렌더
    if (isPublic) {
        return (
            <div className="min-h-screen bg-background">
                <ClientThemeHead />
                {children}
            </div>
        );
    }

    const toggle = () => setSidebarOpen((v) => !v);
    const headerProps = { sidebarOpen, onToggleSidebar: toggle, showMenuToggle };
    const headerNode =
        templates.header === "centered" ? <HeaderCentered {...headerProps} /> :
        templates.header === "brand-solid" ? <HeaderBrandSolid {...headerProps} /> :
        templates.header === "gradient" ? <HeaderGradient {...headerProps} /> :
        templates.header === "glass" ? <HeaderGlass {...headerProps} /> :
        templates.header === "compact" ? <HeaderCompact {...headerProps} /> :
        <ClientHeader {...headerProps} />;

    const lnbNode =
        templates.lnb === "icon-only" ? <LnbIconOnly open={sidebarOpen} /> :
        templates.lnb === "grouped-card" ? <LnbGroupedCard open={sidebarOpen} /> :
        templates.lnb === "dark" ? <LnbDark open={sidebarOpen} /> :
        templates.lnb === "floating" ? <LnbFloating open={sidebarOpen} /> :
        templates.lnb === "minimal" ? <LnbMinimal open={sidebarOpen} /> :
        <ClientSidebar open={sidebarOpen} />;

    // top 모드에서 position="header" 는 헤더 내부 오버레이 → paddingTop 은 헤더 높이만큼만
    // position="below" 는 헤더 + 네비 높이만큼 확보 (네비는 sticky 로 처리되므로 사실상 header 높이만)
    return (
        <div className="min-h-screen bg-background">
            <ClientThemeHead />
            <TemplateColorScope slot="header">{headerNode}</TemplateColorScope>
            {!useLnb && menuCfg.topPosition === "header" && <TopNav position="header" align={menuCfg.topAlign} />}
            {/* LNB 하단 위젯 (LNB 사용 + 위치=lnb 일 때) */}
            {useLnb && (lnbHasPoints || lnbHasUser) && (
                <TemplateColorScope slot="lnb">
                    <div
                        className="fixed left-0 z-40 flex flex-col gap-2 border-t border-sidebar-border bg-sidebar-bg p-3"
                        style={{
                            bottom: 0,
                            width: "var(--layout-sidebar-w, 14rem)",
                            transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
                            transition: "transform 200ms",
                        }}
                    >
                        {lnbHasPoints && <PointsWidget style="lnb" />}
                        {lnbHasUser && <UserWidget style="lnb" />}
                    </div>
                </TemplateColorScope>
            )}
            {/* 모바일 LNB 백드롭 */}
            {isMobile && useLnb && sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-30 bg-black/40 lg:hidden"
                    aria-hidden="true"
                />
            )}
            <div className="flex" style={{ paddingTop: "var(--layout-header-h, 3.5rem)" }}>
                {useLnb && <TemplateColorScope slot="lnb">{lnbNode}</TemplateColorScope>}
                <div
                    className="flex min-w-0 flex-1 flex-col transition-[margin] duration-200"
                    style={{ marginLeft: !isMobile && useLnb && sidebarOpen ? lnbWidth : 0 }}
                >
                    {!useLnb && menuCfg.topPosition === "below" && <TopNav position="below" align={menuCfg.topAlign} />}
                    <main className="min-w-0 flex-1 bg-background-secondary p-6">
                        <div className="mx-auto w-full max-w-[1440px]">
                            {children}
                        </div>
                    </main>
                    {(footerHasPoints || footerHasUser) && (
                        <TemplateColorScope slot="footer">
                            <div className="flex flex-wrap items-center justify-end gap-4 border-t border-border bg-background px-6 py-2">
                                {footerHasPoints && <PointsWidget style="footer" />}
                                {footerHasUser && <UserWidget style="footer" />}
                            </div>
                        </TemplateColorScope>
                    )}
                    <TemplateColorScope slot="footer"><ClientFooter /></TemplateColorScope>
                </div>
            </div>
        </div>
    );
}
