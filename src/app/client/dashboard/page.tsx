"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { useDashboardBlocks, useDashboardText } from "@/lib/templates/useClientTemplates";
import {
    TitleBlock, SubtitleBlock, BannerBlock, BalanceStatsBlock,
    QuickLinksBlock, RecentOrdersBlock, ChargeSummaryBlock,
    PointActivityBlock, ProductsHighlightBlock,
} from "@/components/client-templates/dashboard-blocks/blocks";
import { DashboardNotices } from "@/components/client-templates/dashboard-extras/DashboardNotices";
import { DashboardFaqs } from "@/components/client-templates/dashboard-extras/DashboardFaqs";
import { DashboardEditor } from "@/components/client-templates/dashboard-blocks/DashboardEditor";
import type { Balance, Order } from "@/components/client-templates/dashboard-blocks/shared";
import type { DashboardBlock } from "@/lib/templates/dashboard-blocks";
import { shade } from "@/lib/templates/color-utils";

export default function ClientDashboardPage() {
    const [balance, setBalance] = useState<Balance | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [canEdit, setCanEdit] = useState(false);
    const blocks = useDashboardBlocks();
    const texts = useDashboardText();

    useEffect(() => {
        // ds_admin 만 인라인 편집 허용 (총판 themeJson 수정 권한)
        try {
            const token = localStorage.getItem("accessToken");
            if (token) {
                const payload = JSON.parse(atob(token.split(".")[1]));
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setCanEdit(payload.role === "ds_admin");
            }
        } catch { /* skip */ }
    }, []);

    useEffect(() => {
        Promise.all([
            apiFetch("/api/v1/client/balance").then((r) => r.json() as Promise<{ data?: Balance }>),
            apiFetch("/api/v1/client/orders?perPage=5").then((r) => r.json() as Promise<{ data?: Order[] }>),
        ]).then(([bJson, oJson]) => {
            if (bJson.data) setBalance(bJson.data);
            if (oJson.data) setOrders(oJson.data);
        }).catch(() => {}).finally(() => setLoading(false));
    }, []);

    const colorScopeStyle = (color?: string): React.CSSProperties | undefined => {
        if (!color) return undefined;
        return {
            // 블록 내부 모든 primary 컬러를 지정 컬러로 오버라이드 (CSS 변수 스코프)
            ["--color-primary" as string]: color,
            ["--color-primary-hover" as string]: shade(color, -10),
            ["--color-primary-foreground" as string]: "#ffffff",
            // 텍스트 위주 블록(title/subtitle 등)을 위한 직접 적용 컬러
            color,
        } as React.CSSProperties;
    };

    const renderBlock = (b: DashboardBlock) => {
        const v = b.variant ?? "default";
        const inner = (() => {
            switch (b.id) {
                case "title":              return <TitleBlock text={texts.title} variant={v} color={b.color} />;
                case "subtitle":           return <SubtitleBlock text={texts.subtitle} variant={v} color={b.color} />;
                case "banner":             return <BannerBlock
                    brand={texts.bannerBrand}
                    title={texts.bannerTitle}
                    subtitle={texts.bannerSubtitle}
                    ctaLabel={texts.bannerCta}
                    variant={v}
                    color={b.color}
                />;
                case "balance-stats":      return <BalanceStatsBlock balance={balance} variant={v} />;
                case "quick-links":        return <QuickLinksBlock variant={v} />;
                case "recent-orders":      return <RecentOrdersBlock orders={orders} loading={loading} variant={v} />;
                case "charge-summary":     return <ChargeSummaryBlock balance={balance} variant={v} color={b.color} />;
                case "point-activity":     return <PointActivityBlock balance={balance} variant={v} color={b.color} />;
                case "products-highlight": return <ProductsHighlightBlock variant={v} />;
                case "notices":            return <DashboardNotices variant={v} />;
                case "faqs":               return <DashboardFaqs variant={v} />;
                default: return null;
            }
        })();
        // 컬러가 지정된 블록은 CSS 변수 스코프로 내부 primary 색상을 일괄 오버라이드
        if (!b.color) return inner;
        return <div style={colorScopeStyle(b.color)}>{inner}</div>;
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <DashboardEditor canEdit={canEdit} initialBlocks={blocks} renderBlock={renderBlock} />
        </div>
    );
}
