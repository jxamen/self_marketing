"use client";

import { useEffect, useMemo } from "react";
import { useDistributor } from "@/lib/contexts/DistributorContext";

type ThemeRaw = Record<string, string>;

// themeJson 키 → CSS Variable 매핑
const CSS_VAR_MAP: Record<string, string[]> = {
    primaryColor: ["--color-primary", "--color-info"],
    primaryHoverColor: ["--color-primary-hover"],
    headingColor: ["--color-heading"],
    backgroundColor: ["--color-bg"],
    backgroundSecondary: ["--color-bg-secondary", "--color-border-light"],
    borderColor: ["--color-border", "--color-bg-tertiary", "--color-sidebar-border"],
    successColor: ["--color-success"],
    errorColor: ["--color-error"],
    warningColor: ["--color-warning"],
    headerBackground: ["--color-header-bg"],
    headerText: ["--color-header-fg"],
    sidebarBackground: ["--color-sidebar-bg"],
    sidebarText: ["--color-sidebar-fg", "--color-sidebar-heading"],
    sidebarHoverBackground: ["--color-sidebar-bg-hover"],
    sidebarHoverText: ["--color-sidebar-fg-hover"],
    sidebarActiveBackground: ["--color-sidebar-bg-active"],
    sidebarActiveText: ["--color-sidebar-fg-active"],
    contentBackground: ["--color-bg-secondary"],
};

export type ParsedTheme = {
    brandName: string;
    siteTitle: string;
    siteDescription: string;
    logoKey: string;
    faviconKey: string;
    fontFamily: string;
    fontHeadingWeight: string;
};

export function useClientTheme(): ParsedTheme {
    const distributor = useDistributor();

    return useMemo(() => {
        const parsed: ParsedTheme = {
            brandName: distributor.name,
            siteTitle: "",
            siteDescription: "",
            logoKey: "",
            faviconKey: "",
            fontFamily: "Inter",
            fontHeadingWeight: "600",
        };

        if (distributor.themeJson) {
            try {
                const raw = JSON.parse(distributor.themeJson) as ThemeRaw;
                if (raw.brandName) parsed.brandName = raw.brandName;
                if (raw.siteTitle) parsed.siteTitle = raw.siteTitle;
                if (raw.siteDescription) parsed.siteDescription = raw.siteDescription;
                if (raw.logoKey) parsed.logoKey = raw.logoKey;
                if (raw.faviconKey) parsed.faviconKey = raw.faviconKey;
                if (raw.fontFamily) parsed.fontFamily = raw.fontFamily;
                if (raw.fontHeadingWeight) parsed.fontHeadingWeight = raw.fontHeadingWeight;
            } catch { /* */ }
        }

        return parsed;
    }, [distributor]);
}

/**
 * 클라이언트 페이지에 총판 테마를 동적으로 적용한다.
 * - CSS Variables (컬러, radius, 폰트)
 * - document.title, meta description
 * - favicon
 * - Google Fonts 로드
 */
export function ClientThemeHead() {
    const distributor = useDistributor();
    const theme = useClientTheme();

    // CSS Variables 주입
    useEffect(() => {
        if (!distributor.themeJson) return;

        let raw: ThemeRaw;
        try { raw = JSON.parse(distributor.themeJson); } catch { return; }

        const cssRules: string[] = [];
        for (const [jsonKey, cssVars] of Object.entries(CSS_VAR_MAP)) {
            if (raw[jsonKey]) {
                for (const cssVar of cssVars) {
                    cssRules.push(`${cssVar}:${raw[jsonKey]}`);
                }
            }
        }
        if (raw.borderRadius) cssRules.push(`--radius-md:${raw.borderRadius}px`);
        if (raw.fontFamily) cssRules.push(`--font-sans:'${raw.fontFamily}',sans-serif`);

        // 본문 텍스트 색상 자동 파생 — headingColor + backgroundColor 를 섞어
        // 어두운 테마/밝은 테마 모두에서 적절한 대비를 확보한다
        const headingC = raw.headingColor;
        const bgC = raw.backgroundColor;
        if (headingC && bgC) {
            cssRules.push(`--color-fg:color-mix(in srgb, ${headingC} 80%, ${bgC})`);
            cssRules.push(`--color-foreground:color-mix(in srgb, ${headingC} 80%, ${bgC})`);
            cssRules.push(`--color-fg-secondary:color-mix(in srgb, ${headingC} 55%, ${bgC})`);
            cssRules.push(`--color-foreground-secondary:color-mix(in srgb, ${headingC} 55%, ${bgC})`);
            cssRules.push(`--color-muted:color-mix(in srgb, ${headingC} 35%, ${bgC})`);
        }
        // 레이아웃 크기 (JSON에 number 로 저장되어도 안전하게 처리)
        const rawAny = raw as unknown as Record<string, unknown>;
        const headerH = Number(rawAny.headerHeight);
        if (Number.isFinite(headerH) && headerH > 0) cssRules.push(`--layout-header-h:${headerH}px`);
        const sidebarW = Number(rawAny.sidebarWidth);
        if (Number.isFinite(sidebarW) && sidebarW > 0) cssRules.push(`--layout-sidebar-w:${sidebarW}px`);
        const footerP = Number(rawAny.footerPadding);
        if (Number.isFinite(footerP) && footerP >= 0) cssRules.push(`--layout-footer-p:${footerP}px`);

        if (cssRules.length > 0) {
            const styleId = "distributor-theme";
            let el = document.getElementById(styleId) as HTMLStyleElement | null;
            if (!el) {
                el = document.createElement("style");
                el.id = styleId;
                document.head.appendChild(el);
            }
            el.textContent = `:root{${cssRules.join(";")}}`;
        }

        return () => {
            document.getElementById("distributor-theme")?.remove();
        };
    }, [distributor.themeJson]);

    // Title
    useEffect(() => {
        const title = theme.siteTitle || theme.brandName || distributor.name;
        document.title = title;
    }, [theme, distributor]);

    // Meta description
    useEffect(() => {
        if (!theme.siteDescription) return;
        let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
        if (!meta) {
            meta = document.createElement("meta");
            meta.name = "description";
            document.head.appendChild(meta);
        }
        meta.content = theme.siteDescription;
    }, [theme.siteDescription]);

    // Favicon
    useEffect(() => {
        if (!theme.faviconKey) return;
        const url = `/api/v1/hq/distributors/${distributor.id}/design-upload?key=${encodeURIComponent(theme.faviconKey)}`;
        let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
        if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
        }
        link.href = url;
    }, [theme.faviconKey, distributor.id]);

    // Google Fonts
    useEffect(() => {
        if (!theme.fontFamily || theme.fontFamily === "Inter" || theme.fontFamily === "system-ui") return;
        const fontId = `theme-font-${theme.fontFamily.replace(/\s/g, "-")}`;
        if (document.getElementById(fontId)) return;
        const link = document.createElement("link");
        link.id = fontId;
        link.rel = "stylesheet";
        link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(theme.fontFamily)}:wght@300;400;500;600;700&display=swap`;
        document.head.appendChild(link);
    }, [theme.fontFamily]);

    return null;
}
