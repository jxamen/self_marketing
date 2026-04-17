import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { users } from "@/lib/db/schema/auth";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";
import { like, or, inArray, asc } from "drizzle-orm";
import { and } from "drizzle-orm";

/** GET /api/v1/hq/users/search?q=...&limit=20 — 전체 유저 검색 (이메일/이름) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
        const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? "20");
        const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 50) : 20;
        const idsRaw = req.nextUrl.searchParams.get("ids");

        const conditions = [];

        // 특정 ID만 조회 (셀렉터 초기 하이드레이션용)
        if (idsRaw) {
            const ids = idsRaw.split(",").map((s) => Number(s)).filter((n) => Number.isFinite(n) && n > 0);
            if (ids.length === 0) return ok([]);
            conditions.push(inArray(users.id, ids));
        } else if (q.length >= 2) {
            conditions.push(or(
                like(users.email, `%${q}%`),
                like(users.name, `%${q}%`),
            )!);
        } else {
            // 검색어 2자 미만이면 빈 결과
            return ok([]);
        }

        const where = and(...conditions);

        const rows = await db
            .select({
                id: users.id,
                email: users.email,
                name: users.name,
                role: users.role,
            })
            .from(users)
            .where(where)
            .orderBy(asc(users.name))
            .limit(limit);

        return ok(rows);
    } catch (e) {
        console.error("GET /hq/users/search error:", e);
        return errors.internal();
    }
}
