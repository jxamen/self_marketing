import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionPageService, MissionPageError } from "@/lib/services/mission-pages/mission-page.service";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** POST /api/v1/hq/mission-pages/:id/publish — 발행 (스냅샷 생성) */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const svc = new MissionPageService(db);
        const result = await svc.publish(Number(id), auth.userId);
        return ok(result);
    } catch (e) {
        if (e instanceof MissionPageError) return error(e.code, e.message, 400);
        console.error("POST /hq/mission-pages/:id/publish error:", e);
        return errors.internal();
    }
}
