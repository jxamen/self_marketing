import type { ReactNode } from "react";
import type { TemplateSlot } from "@/lib/templates/client-templates";
import type { MenuConfig } from "@/lib/client-menu-config";
import type { DashboardBlock } from "@/lib/templates/dashboard-blocks";

export type DesignPanelApi = {
    fetchDistributor: () => Promise<{ id: number; name: string; domain: string | null; themeJson: string | null } | null>;
    saveTheme: (themeJson: string) => Promise<{ ok: boolean; errorMessage?: string }>;
    uploadFile: (file: File, type: "logo" | "favicon") => Promise<string | null>;
    getImageUrl: (key: string) => string;
};

export type ThemeConfig = {
    brandName: string;
    siteTitle: string;
    siteDescription: string;
    primaryColor: string;
    primaryHoverColor: string;
    headingColor: string;
    backgroundColor: string;
    backgroundSecondary: string;
    borderColor: string;
    successColor: string;
    errorColor: string;
    warningColor: string;
    headerBackground: string;
    headerText: string;
    sidebarBackground: string;
    sidebarText: string;
    sidebarHoverBackground: string;
    sidebarHoverText: string;
    sidebarActiveBackground: string;
    sidebarActiveText: string;
    contentBackground: string;
    borderRadius: string;
    logoKey: string;
    faviconKey: string;
    fontFamily: string;
    fontHeadingWeight: string;
    templates?: Record<TemplateSlot, string>;
    menuConfig?: MenuConfig;
    headerHeight?: number;       // px, 기본 56
    sidebarWidth?: number;       // px, 기본 224 (icon-only 는 64 고정)
    footerPadding?: number;      // px, 기본 16 (상하 padding)
    menuPlacement?: "lnb" | "top";           // 메뉴 위치: 좌측 LNB 또는 상단 네비
    menuTopPosition?: "header" | "below";    // top 일 때 헤더 내부 / 헤더 아래
    menuTopAlign?: "left" | "center" | "right"; // top 네비 가로 정렬
    dashboardShowNotices?: boolean;          // 대시보드에 공지사항 노출
    dashboardShowFaqs?: boolean;             // 대시보드에 FAQ 노출
    dashboardBlocks?: DashboardBlock[];      // 대시보드 블록 배치
    dashboardTitle?: string;                 // 대시보드 타이틀
    dashboardSubtitle?: string;              // 대시보드 서브타이틀
    dashboardBannerBrand?: string;           // 히어로 배너 브랜드명 (빈값이면 총판명)
    dashboardBannerTitle?: string;           // 히어로 배너 제목
    dashboardBannerSubtitle?: string;        // 히어로 배너 설명
    dashboardBannerCta?: string;             // 히어로 배너 버튼 텍스트
    headerWidgets?: {
        points: { show: boolean; position: "header" | "lnb" | "footer" };
        user: { show: boolean; position: "header" | "lnb" | "footer" };
    };
    templateColors?: Partial<Record<TemplateSlot, string>>; // 페이지 템플릿별 컬러 오버라이드
};

export type Distributor = { id: number; name: string; domain: string | null; themeJson: string | null };

export type TabKey = "brand" | "branding" | "templates" | "dashboard" | "menu";

export type DesignPanelProps = {
    api: DesignPanelApi;
    breadcrumb?: ReactNode;
    titleSuffix?: string; // "— 디자인 설정" 등
    subtitle?: string;
    menuTabExtra?: ReactNode;  // 메뉴 탭 하단에 끼워넣을 추가 섹션 (URL 별칭 등)
};
