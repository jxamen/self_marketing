/**
 * URL 별칭 맵 KV 캐시
 *
 * 키 규약:
 *   alias:map:v1:<distributorId>   → AliasMap JSON
 *   alias:host:v1:<host>           → distributorId (host → id 해석)
 *
 * TTL: 60초 (짧게 유지 — 별칭 변경 시 invalidate 호출)
 */

import type { AliasMap } from "./url-alias.types";
import { UrlAliasService } from "./url-alias.service";
import { createDb } from "@/lib/db";
import { distributors } from "@/lib/db/schema/distributors";
import { and, eq } from "drizzle-orm";

const TTL_SECONDS = 60;

type Env = { CACHE?: KVNamespace; DB: D1Database };

const keys = {
    map: (distributorId: number) => `alias:map:v1:${distributorId}`,
    host: (host: string) => `alias:host:v1:${host}`,
};

/** 총판의 별칭 맵 조회 — KV 우선, 없으면 D1에서 적재 */
export async function getAliasMapCached(env: Env, distributorId: number): Promise<AliasMap> {
    if (env.CACHE) {
        const cached = await env.CACHE.get(keys.map(distributorId));
        if (cached) {
            try {
                return JSON.parse(cached) as AliasMap;
            } catch { /* corrupt cache, fall through */ }
        }
    }

    const db = createDb(env.DB);
    const svc = new UrlAliasService(db);
    const map = await svc.getAliasMap(distributorId);

    if (env.CACHE) {
        await env.CACHE.put(keys.map(distributorId), JSON.stringify(map), {
            expirationTtl: TTL_SECONDS,
        });
    }
    return map;
}

/** host → distributorId 해석 — KV 우선, 없으면 D1에서 적재 */
export async function getDistributorIdByHostCached(env: Env, host: string): Promise<number | null> {
    if (env.CACHE) {
        const cached = await env.CACHE.get(keys.host(host));
        if (cached === "__none__") return null;
        if (cached) {
            const n = Number(cached);
            if (Number.isFinite(n)) return n;
        }
    }

    const db = createDb(env.DB);
    const row = await db
        .select({ id: distributors.id })
        .from(distributors)
        .where(and(eq(distributors.domain, host), eq(distributors.status, "active")))
        .get();

    const id = row?.id ?? null;
    if (env.CACHE) {
        await env.CACHE.put(keys.host(host), id === null ? "__none__" : String(id), {
            expirationTtl: TTL_SECONDS,
        });
    }
    return id;
}

/** 별칭 맵 캐시 무효화 — upsert/delete 시 호출 */
export async function invalidateAliasMapCache(env: Env, distributorId: number): Promise<void> {
    if (!env.CACHE) return;
    await env.CACHE.delete(keys.map(distributorId));
}
