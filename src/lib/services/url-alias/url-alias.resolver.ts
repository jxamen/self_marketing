import type { AliasMap, UrlAliasSection } from "./url-alias.types";

/**
 * 순수 함수: 경로 치환
 *
 * rewriteSegment("/client/shop/123", "client", map)
 *   → "/client/products/123"     (proxy 수신 시 alias→canonical)
 *
 * rewriteSegment("/client/products/123", "client", map, "toAlias")
 *   → "/client/shop/123"         (링크 출력 시 canonical→alias)
 *
 * 규칙:
 *   - section prefix (/client 또는 /distributor) 다음 세그먼트 1개만 치환
 *   - 쿼리/해시는 호출자가 처리 (이 함수는 pathname만)
 *   - 맵에 없으면 원본 그대로 반환
 */

type Direction = "toCanonical" | "toAlias";

function getSectionFromPath(pathname: string): { section: UrlAliasSection; prefix: string; rest: string } | null {
    if (pathname.startsWith("/client/") || pathname === "/client") {
        const rest = pathname.slice("/client".length);  // "/products/..." or ""
        return { section: "client", prefix: "/client", rest };
    }
    if (pathname.startsWith("/distributor/") || pathname === "/distributor") {
        const rest = pathname.slice("/distributor".length);
        return { section: "distributor", prefix: "/distributor", rest };
    }
    return null;
}

function splitFirstSegment(rest: string): { first: string; tail: string } {
    // rest: "" | "/" | "/products" | "/products/123/edit"
    if (rest === "" || rest === "/") return { first: "", tail: "" };
    const trimmed = rest.startsWith("/") ? rest.slice(1) : rest;
    const slashIdx = trimmed.indexOf("/");
    if (slashIdx === -1) return { first: trimmed, tail: "" };
    return { first: trimmed.slice(0, slashIdx), tail: trimmed.slice(slashIdx) };
}

function resolve(pathname: string, map: AliasMap, direction: Direction): string {
    const parsed = getSectionFromPath(pathname);
    if (!parsed) return pathname;

    const sectionMap = map[parsed.section];
    if (!sectionMap) return pathname;

    const { first, tail } = splitFirstSegment(parsed.rest);
    if (!first) return pathname;

    const table = direction === "toCanonical" ? sectionMap.reverse : sectionMap.forward;
    const replaced = table[first];
    if (!replaced) return pathname;

    return `${parsed.prefix}/${replaced}${tail}`;
}

/** alias → canonical (proxy rewrite 시) */
export function resolveToCanonical(pathname: string, map: AliasMap): string {
    return resolve(pathname, map, "toCanonical");
}

/** canonical → alias (링크 출력 시) */
export function resolveToAlias(pathname: string, map: AliasMap): string {
    return resolve(pathname, map, "toAlias");
}

/**
 * alias가 설정되어 있는 canonical에 직접 접근한 경우 판정
 *   - /client/products 직접 입력 & 별칭 "shop" 존재 → true (alias로 301 redirect 대상)
 *   - 별칭 없는 경로 → false
 */
export function hasAliasForCanonical(pathname: string, map: AliasMap): boolean {
    const parsed = getSectionFromPath(pathname);
    if (!parsed) return false;
    const sectionMap = map[parsed.section];
    if (!sectionMap) return false;
    const { first } = splitFirstSegment(parsed.rest);
    if (!first) return false;
    return first in sectionMap.forward;
}
