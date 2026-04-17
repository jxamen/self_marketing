import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionPageService, MissionPageError } from "@/lib/services/mission-pages/mission-page.service";
import { missionPageListQuerySchema, createMissionPageSchema } from "@/lib/validators/mission-page.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";

/** GET /api/v1/hq/mission-pages — 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const url = new URL(req.url);
        const input = missionPageListQuerySchema.parse(Object.fromEntries(url.searchParams));
        const svc = new MissionPageService(db);
        const result = await svc.list(input);
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/mission-pages error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/mission-pages — 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const body = await req.json();
        const input = createMissionPageSchema.parse(body);
        const svc = new MissionPageService(db);
        const result = await svc.create(input, auth.userId);
        return ok(result, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MissionPageError) return error(e.code, e.message, 400);
        console.error("POST /hq/mission-pages error:", e);
        return errors.internal();
    }
}
