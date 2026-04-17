import type { Distributor } from "./types";

/** 프리뷰 도메인 해석 — 현재 포트 유지, 총판 도메인이 있으면 우선 */
export function resolvePreviewHost(dist: Distributor | null | undefined): string {
    if (typeof window === "undefined") return "";
    const currentHost = window.location.host;
    const portMatch = currentHost.match(/:(\d+)$/);
    const portSuffix = portMatch ? `:${portMatch[1]}` : "";
    if (dist?.domain) {
        return /:\d+$/.test(dist.domain) ? dist.domain : `${dist.domain}${portSuffix}`;
    }
    return currentHost;
}
