import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MissionPageService } from "@/lib/services/mission-pages/mission-page.service";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/hq/mission-pages/templates?missionType=QUIZ */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const missionType = new URL(req.url).searchParams.get("missionType") as "QUIZ" | "CAPTURE_VERIFY" | null;
        const svc = new MissionPageService(db);
        const rows = await svc.listTemplates(missionType ?? undefined);
        return ok(rows);
    } catch (e) {
        console.error("GET /hq/mission-pages/templates error:", e);
        return errors.internal();
    }
}
