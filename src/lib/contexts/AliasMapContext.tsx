"use client";

import { createContext, useContext, useCallback } from "react";
import { useRouter } from "next/navigation";
import NextLink, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { resolveToAlias } from "@/lib/services/url-alias/url-alias.resolver";
import type { AliasMap, UrlAliasSection } from "@/lib/services/url-alias/url-alias.types";

type Ctx = {
    map: AliasMap;
    section: UrlAliasSection | null;  // 현재 페이지가 속한 섹션 (client | distributor)
};

const AliasMapContext = createContext<Ctx>({ map: {}, section: null });

export function AliasMapProvider({
    map,
    section,
    children,
}: {
    map: AliasMap;
    section: UrlAliasSection | null;
    children: ReactNode;
}) {
    return (
        <AliasMapContext.Provider value={{ map, section }}>
            {children}
        </AliasMapContext.Provider>
    );
}

/** 현재 컨텍스트의 맵을 반환 */
export function useAliasMap(): Ctx {
    return useContext(AliasMapContext);
}

/**
 * canonical pathname 을 alias로 변환
 *   예: ("/client/products/123", map) → "/products/123"   (section prefix 제거)
 *       ("/products", map) → "/shop" 등
 *
 * 사용자 노출 URL은 항상 prefix 없는 경로 ("/shop/...")
 * 내부 canonical 은 "/client/..." 를 받음
 */
export function toPublicAlias(pathname: string, ctx: Ctx): string {
    if (!pathname) return pathname;
    if (/^https?:\/\//.test(pathname)) return pathname;   // 외부 링크
    if (!pathname.startsWith("/")) return pathname;       // 상대경로
    if (pathname === "/") return pathname;

    const { map, section } = ctx;

    // /client/... 형식이면 alias 치환 후 prefix 제거
    if (pathname.startsWith("/client/") || pathname === "/client") {
        const aliased = resolveToAlias(pathname, map);
        const stripped = aliased.startsWith("/client") ? aliased.slice("/client".length) || "/" : aliased;
        return stripped;
    }

    // /distributor/... 는 prefix 유지하면서 세그먼트 치환
    if (pathname.startsWith("/distributor/") || pathname === "/distributor") {
        return resolveToAlias(pathname, map);
    }

    // prefix 없는 경로 ("/dashboard", "/products/123" 등)
    //   → 현재 section 기준으로 alias 치환
    if (section === "client") {
        // "/dashboard" → "/client/dashboard" 로 내부 변환 후 alias 치환, 다시 prefix 제거
        const aliased = resolveToAlias("/client" + pathname, map);
        return aliased.startsWith("/client") ? aliased.slice("/client".length) || "/" : aliased;
    }

    return pathname;
}

/** 훅: canonical path → alias path 변환 함수 반환 */
export function useAliasPath(): (href: string) => string {
    const ctx = useAliasMap();
    return useCallback((href: string) => toPublicAlias(href, ctx), [ctx]);
}

/**
 * AliasLink — Next.js Link 래퍼
 *   href 로 canonical 을 받으면 자동으로 alias 로 변환
 */
export function AliasLink(
    props: Omit<LinkProps, "href"> & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode },
) {
    const { href, children, ...rest } = props;
    const toAlias = useAliasPath();
    return (
        <NextLink href={toAlias(href)} {...rest}>
            {children}
        </NextLink>
    );
}

/** router 래퍼: push/replace 시 alias 자동 변환 */
export function useAliasRouter() {
    const router = useRouter();
    const toAlias = useAliasPath();
    return {
        push: (href: string) => router.push(toAlias(href)),
        replace: (href: string) => router.replace(toAlias(href)),
        back: () => router.back(),
        forward: () => router.forward(),
        refresh: () => router.refresh(),
        prefetch: (href: string) => router.prefetch(toAlias(href)),
    };
}
