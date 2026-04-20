import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { resolveToCanonical, hasAliasForCanonical } from "@/lib/services/url-alias/url-alias.resolver";
import { getAliasMapCached, getDistributorIdByHostCached } from "@/lib/services/url-alias/url-alias.cache";
import type { AliasMap } from "@/lib/services/url-alias/url-alias.types";

/**
 * 도메인 + URL 별칭 미들웨어
 *
 * 처리 순서:
 *   1. 제외 경로 (api, _next, favicon 등) → pass-through
 *   2. HQ 도메인: 루트 → /dashboard redirect, 그 외 통과
 *   3. 총판 도메인:
 *      3-1. 루트 → /login redirect
 *      3-2. 별칭 역해석: alias 세그먼트 → canonical
 *      3-3. canonical 직접 접근 & 별칭 존재 → alias로 redirect (주소창 일관성)
 *      3-4. 클라이언트 경로 → /client/* 로 rewrite (내부)
 */

const CLIENT_ROUTES = [
    "/login",
    "/signup",
    "/dashboard",
    "/orders",
    "/products",
    "/wallet",
    "/charge",
    "/profile",
    "/notices",
    "/faqs",
];

const EXCLUDE_PREFIXES = [
    "/api/",
    "/client/",
    "/_next/",
    "/favicon",
    "/distributor",
    "/reviewer",
    "/media-portal",
    "/m/",
];

const HQ_HOSTS = ["localhost", "127.0.0.1"];
const MEDIA_HOSTS = ["media.local"];

function isHqDomain(host: string): boolean {
    return HQ_HOSTS.some((h) => host.startsWith(h));
}

function isMediaDomain(host: string): boolean {
    return MEDIA_HOSTS.some((h) => host.startsWith(h));
}

/**
 * 총판 도메인의 public 경로를 /client/... 로 정규화
 *   "/products"      → "/client/products"
 *   "/products/123"  → "/client/products/123"
 *   그 외는 null 반환 (CLIENT_ROUTES에 해당 안 함)
 */
function toClientInternalPath(pathname: string): string | null {
    for (const route of CLIENT_ROUTES) {
        if (pathname === route || pathname.startsWith(route + "/")) {
            return "/client" + pathname;
        }
    }
    return null;
}

/**
 * /client/foo → /foo 로 외부 노출용 경로 변환
 *   (별칭 역해석 후 "이 경로는 CLIENT_ROUTES 중 어느 것인가"를 판정하기 위함)
 */
function stripClientPrefix(pathname: string): string {
    if (pathname === "/client" || pathname === "/client/") return "/";
    if (pathname.startsWith("/client/")) return pathname.slice("/client".length);
    return pathname;
}

async function getAliasContext(host: string): Promise<{ distributorId: number; aliasMap: AliasMap } | null> {
    try {
        const { env } = await getCloudflareContext();
        const cfEnv = env as unknown as { CACHE?: KVNamespace; DB: D1Database };
        const distributorId = await getDistributorIdByHostCached(cfEnv, host);
        if (!distributorId) return null;
        const aliasMap = await getAliasMapCached(cfEnv, distributorId);
        return { distributorId, aliasMap };
    } catch {
        return null;
    }
}

export async function middleware(req: NextRequest) {
    const host = req.headers.get("host") ?? "";
    const { pathname, search } = req.nextUrl;

    // 1. 제외 경로
    if (EXCLUDE_PREFIXES.some((p) => pathname.startsWith(p))) {
        return NextResponse.next();
    }

    // 2. HQ 도메인
    if (isHqDomain(host)) {
        if (pathname === "/") {
            return NextResponse.redirect(new URL("/dashboard", req.url));
        }
        return NextResponse.next();
    }

    // 2-1. 매체 도메인 (media.local) — /media-portal/* 네임스페이스만 사용
    if (isMediaDomain(host)) {
        if (pathname === "/") {
            return NextResponse.redirect(new URL("/media-portal", req.url));
        }
        return NextResponse.next();
    }

    // 3. 총판/클라이언트 도메인
    if (pathname === "/") {
        return NextResponse.redirect(new URL("/login", req.url));
    }

    // 3-2, 3-3: 별칭 해석
    const ctx = await getAliasContext(host);

    if (ctx) {
        const aliasMap = ctx.aliasMap;

        // /client/ 네임스페이스 기준으로 맵을 구성했으므로, 외부 경로를 client prefix 붙여 해석
        const asClientPath = "/client" + pathname;

        // alias → canonical 역해석
        const canonicalFull = resolveToCanonical(asClientPath, aliasMap);
        const canonicalStripped = stripClientPrefix(canonicalFull);

        // 3-3: canonical 직접 접근 & 별칭 존재 → alias로 301 redirect
        //      (사용자 혼란 방지 + 주소창 일관성)
        if (canonicalFull === asClientPath && hasAliasForCanonical(asClientPath, aliasMap)) {
            // 이 경로의 canonical이 맵의 forward에 등록되어 있음 → alias 노출로 redirect
            const aliasForward = aliasMap.client?.forward ?? {};
            const stripped = canonicalStripped.startsWith("/") ? canonicalStripped.slice(1) : canonicalStripped;
            const slashIdx = stripped.indexOf("/");
            const firstSeg = slashIdx === -1 ? stripped : stripped.slice(0, slashIdx);
            const tail = slashIdx === -1 ? "" : stripped.slice(slashIdx);
            const aliasSeg = aliasForward[firstSeg];
            if (aliasSeg && aliasSeg !== firstSeg) {
                const dest = new URL(`/${aliasSeg}${tail}${search ?? ""}`, req.url);
                return NextResponse.redirect(dest, 301);
            }
        }

        // 별칭이 적용되어 canonicalStripped 가 원본 pathname 과 다르면,
        // 사용자 URL은 alias 유지, 내부 라우팅만 canonical 로
        if (canonicalStripped !== pathname) {
            const internal = toClientInternalPath(canonicalStripped);
            if (internal) {
                const url = req.nextUrl.clone();
                url.pathname = internal;
                return NextResponse.rewrite(url);
            }
        }
    }

    // 3-4: 클라이언트 경로 → /client/* rewrite
    const internal = toClientInternalPath(pathname);
    if (internal) {
        const url = req.nextUrl.clone();
        url.pathname = internal;
        return NextResponse.rewrite(url);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
