import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionEntryMethodService, EntryMethodError } from "@/lib/services/mission-entry-methods/mission-entry-method.service";
import { updateEntryMethodSchema } from "@/lib/validators/mission-entry-method.validator";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/v1/hq/mission-entry-methods/:id — 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const body = await req.json();
        const input = updateEntryMethodSchema.parse(body);
        const svc = new MissionEntryMethodService(db);
        const row = await svc.update(Number(id), input);
        return ok(row);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof EntryMethodError) return error(e.code, e.message, 400);
        console.error("PATCH /hq/mission-entry-methods/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/mission-entry-methods/:id — 삭제 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const svc = new MissionEntryMethodService(db);
        const result = await svc.remove(Number(id));
        return ok(result);
    } catch (e) {
        if (e instanceof EntryMethodError) return error(e.code, e.message, 400);
        console.error("DELETE /hq/mission-entry-methods/:id error:", e);
        return errors.internal();
    }
}
