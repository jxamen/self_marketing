import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { UrlAliasService, UrlAliasError } from "@/lib/services/url-alias/url-alias.service";
import { upsertAliasSchema, listAliasQuerySchema } from "@/lib/validators/url-alias.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";
import { invalidateAliasMapCache } from "@/lib/services/url-alias/url-alias.cache";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/distributors/:id/url-aliases — 별칭 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const distributorId = Number(id);

        const params2 = Object.fromEntries(req.nextUrl.searchParams);
        const query = listAliasQuerySchema.parse(params2);

        const svc = new UrlAliasService(db);
        const rows = await svc.listAliases(distributorId, query.section);
        return ok(rows);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/distributors/:id/url-aliases error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/distributors/:id/url-aliases — 별칭 생성/수정 (upsert) */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const distributorId = Number(id);

        const body = await req.json();
        const input = upsertAliasSchema.parse(body);

        const svc = new UrlAliasService(db);
        const row = await svc.upsertAlias({
            distributorId,
            section: input.section,
            canonical: input.canonical,
            alias: input.alias,
            isActive: input.isActive,
            actorId: authResult.userId,
        });

        await invalidateAliasMapCache(env, distributorId);

        return ok(row, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof UrlAliasError) return error(e.code, e.message, 400);
        console.error("POST /hq/distributors/:id/url-aliases error:", e);
        return errors.internal();
    }
}
