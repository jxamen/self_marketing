import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionPageService, MissionPageError } from "@/lib/services/mission-pages/mission-page.service";
import { updateMissionPageSchema } from "@/lib/validators/mission-page.validator";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/mission-pages/:id */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const svc = new MissionPageService(db);
        const page = await svc.getById(Number(id));
        if (!page) return errors.notFound("페이지를 찾을 수 없습니다");
        return ok(page);
    } catch (e) {
        console.error("GET /hq/mission-pages/:id error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/mission-pages/:id */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const body = await req.json();
        const input = updateMissionPageSchema.parse(body);
        const svc = new MissionPageService(db);
        const result = await svc.update(Number(id), input, auth.userId);
        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MissionPageError) return error(e.code, e.message, 400);
        console.error("PATCH /hq/mission-pages/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/mission-pages/:id */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const svc = new MissionPageService(db);
        const result = await svc.remove(Number(id));
        return ok(result);
    } catch (e) {
        if (e instanceof MissionPageError) return error(e.code, e.message, 400);
        console.error("DELETE /hq/mission-pages/:id error:", e);
        return errors.internal();
    }
}
