import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionEntryMethodService, EntryMethodError } from "@/lib/services/mission-entry-methods/mission-entry-method.service";
import { createEntryMethodSchema } from "@/lib/validators/mission-entry-method.validator";
import { ok, errors, error } from "@/lib/utils/response";

/** GET /api/v1/hq/mission-entry-methods — 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const activeOnly = req.nextUrl.searchParams.get("activeOnly") === "1";
        const svc = new MissionEntryMethodService(db);
        const rows = await svc.list(activeOnly);
        return ok(rows);
    } catch (e) {
        console.error("GET /hq/mission-entry-methods error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/mission-entry-methods — 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const body = await req.json();
        const input = createEntryMethodSchema.parse(body);
        const svc = new MissionEntryMethodService(db);
        const row = await svc.create(input);
        return ok(row, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof EntryMethodError) return error(e.code, e.message, 400);
        console.error("POST /hq/mission-entry-methods error:", e);
        return errors.internal();
    }
}
