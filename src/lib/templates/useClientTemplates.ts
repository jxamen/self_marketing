"use client";

import { useMemo } from "react";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { DEFAULT_TEMPLATES, resolveTemplate, type TemplateSlot, type TemplateColors } from "./client-templates";
import { mergeDashboardBlocks, type DashboardBlock } from "./dashboard-blocks";

/**
 * 현재 총판의 themeJson에서 템플릿 선택값을 꺼낸다.
 * 각 슬롯별로 resolveTemplate()로 검증된 id를 반환한다.
 */
export function useClientTemplates(): Record<TemplateSlot, string> {
    const distributor = useDistributor();

    return useMemo(() => {
        const parsed = parseTemplates(distributor.themeJson);
        return {
            header: resolveTemplate("header", parsed.header),
            lnb: resolveTemplate("lnb", parsed.lnb),
            footer: resolveTemplate("footer", parsed.footer),
            login: resolveTemplate("login", parsed.login),
            register: resolveTemplate("register", parsed.register),
            products: resolveTemplate("products", parsed.products),
            orders: resolveTemplate("orders", parsed.orders),
            wallet: resolveTemplate("wallet", parsed.wallet),
            "order-form": resolveTemplate("order-form", parsed["order-form"]),
            charge: resolveTemplate("charge", parsed.charge),
            "charge-modal": resolveTemplate("charge-modal", parsed["charge-modal"]),
            profile: resolveTemplate("profile", parsed.profile),
        };
    }, [distributor.themeJson]);
}

/** 대시보드 공지/FAQ 노출 여부 (기본값: 둘 다 true) */
export function useDashboardExtras(): { showNotices: boolean; showFaqs: boolean } {
    const distributor = useDistributor();
    return useMemo(() => {
        if (!distributor.themeJson) return { showNotices: true, showFaqs: true };
        try {
            const parsed = JSON.parse(distributor.themeJson) as {
                dashboardShowNotices?: boolean;
                dashboardShowFaqs?: boolean;
            };
            return {
                showNotices: parsed.dashboardShowNotices !== false,
                showFaqs: parsed.dashboardShowFaqs !== false,
            };
        } catch {
            return { showNotices: true, showFaqs: true };
        }
    }, [distributor.themeJson]);
}

/** 대시보드 블록 설정 반환 — 저장값 + 기본값 병합 */
export function useDashboardBlocks(): DashboardBlock[] {
    const distributor = useDistributor();
    return useMemo(() => {
        if (!distributor.themeJson) return mergeDashboardBlocks(undefined);
        try {
            const parsed = JSON.parse(distributor.themeJson) as {
                dashboardBlocks?: Partial<DashboardBlock>[];
            };
            return mergeDashboardBlocks(parsed.dashboardBlocks);
        } catch {
            return mergeDashboardBlocks(undefined);
        }
    }, [distributor.themeJson]);
}

export type WidgetPosition = "header" | "lnb" | "footer";
export type HeaderWidgetsConfig = {
    points: { show: boolean; position: WidgetPosition };
    user:   { show: boolean; position: WidgetPosition };
};

/** 헤더 우측 위젯 (포인트, 유저 버튼) 노출 여부 + 위치 */
export function useHeaderWidgetsConfig(): HeaderWidgetsConfig {
    const distributor = useDistributor();
    return useMemo(() => {
        const def: HeaderWidgetsConfig = {
            points: { show: true, position: "header" },
            user:   { show: true, position: "header" },
        };
        if (!distributor.themeJson) return def;
        try {
            const parsed = JSON.parse(distributor.themeJson) as { headerWidgets?: Partial<HeaderWidgetsConfig> };
            const w = parsed.headerWidgets ?? {};
            const norm = (v: Partial<{ show: boolean; position: string }> | undefined, fallback: { show: boolean; position: WidgetPosition }) => ({
                show: typeof v?.show === "boolean" ? v.show : fallback.show,
                position: (v?.position === "lnb" || v?.position === "footer" || v?.position === "header") ? v.position : fallback.position,
            });
            return {
                points: norm(w.points, def.points),
                user: norm(w.user, def.user),
            };
        } catch { return def; }
    }, [distributor.themeJson]);
}

/** 대시보드 타이틀/서브타이틀/배너 텍스트 — 커스터마이징 가능 */
export function useDashboardText(): {
    title: string;
    subtitle: string;
    bannerBrand: string;
    bannerTitle: string;
    bannerSubtitle: string;
    bannerCta: string;
} {
    const distributor = useDistributor();
    return useMemo(() => {
        const def = {
            title: "대시보드",
            subtitle: "주문 현황과 잔액을 확인합니다",
            bannerBrand: "",
            bannerTitle: "환영합니다",
            bannerSubtitle: "쉽고 빠른 리워드 마케팅을 시작해보세요",
            bannerCta: "새 주문 만들기",
        };
        if (!distributor.themeJson) return def;
        try {
            const p = JSON.parse(distributor.themeJson) as Record<string, string | undefined>;
            const pick = (key: string, fallback: string) => (p[key] && p[key]!.trim()) ? p[key]! : fallback;
            return {
                title: pick("dashboardTitle", def.title),
                subtitle: pick("dashboardSubtitle", def.subtitle),
                bannerBrand: p.dashboardBannerBrand ?? "",
                bannerTitle: pick("dashboardBannerTitle", def.bannerTitle),
                bannerSubtitle: pick("dashboardBannerSubtitle", def.bannerSubtitle),
                bannerCta: pick("dashboardBannerCta", def.bannerCta),
            };
        } catch { return def; }
    }, [distributor.themeJson]);
}

/** 모든 슬롯의 컬러 오버라이드를 반환 */
export function useTemplateColors(): TemplateColors {
    const distributor = useDistributor();
    return useMemo(() => {
        if (!distributor.themeJson) return {};
        try {
            const parsed = JSON.parse(distributor.themeJson) as { templateColors?: TemplateColors };
            const out: TemplateColors = {};
            const src = parsed.templateColors ?? {};
            for (const k of Object.keys(src) as TemplateSlot[]) {
                const v = src[k];
                if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v)) out[k] = v;
            }
            return out;
        } catch { return {}; }
    }, [distributor.themeJson]);
}

/** 특정 슬롯의 컬러 오버라이드 (없으면 undefined → 기본 테마 컬러 사용) */
export function useTemplateColor(slot: TemplateSlot): string | undefined {
    return useTemplateColors()[slot];
}

function parseTemplates(themeJson: string | null): Partial<Record<TemplateSlot, string>> {
    if (!themeJson) return {};
    try {
        const parsed = JSON.parse(themeJson) as { templates?: Partial<Record<TemplateSlot, string>> };
        return parsed.templates ?? {};
    } catch {
        return {};
    }
}

export type MenuTopPosition = "header" | "below";
export type MenuTopAlign = "left" | "center" | "right";
export type MenuPlacementConfig = {
    placement: "lnb" | "top";
    topPosition: MenuTopPosition;
    topAlign: MenuTopAlign;
};

/**
 * 메뉴 위치/정렬 설정 일괄 반환
 */
export function useMenuConfig(): MenuPlacementConfig {
    const distributor = useDistributor();
    return useMemo(() => {
        const def: MenuPlacementConfig = { placement: "lnb", topPosition: "below", topAlign: "center" };
        if (!distributor.themeJson) return def;
        try {
            const parsed = JSON.parse(distributor.themeJson) as {
                menuPlacement?: string;
                menuTopPosition?: string;
                menuTopAlign?: string;
            };
            return {
                placement: parsed.menuPlacement === "top" ? "top" : "lnb",
                topPosition: parsed.menuTopPosition === "header" ? "header" : "below",
                topAlign: parsed.menuTopAlign === "left" ? "left"
                    : parsed.menuTopAlign === "right" ? "right"
                    : "center",
            };
        } catch {
            return def;
        }
    }, [distributor.themeJson]);
}

/** @deprecated useMenuConfig().placement 사용 */
export function useMenuPlacement(): "lnb" | "top" {
    return useMenuConfig().placement;
}

export { DEFAULT_TEMPLATES };
