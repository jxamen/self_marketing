import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MediaService(db);
        const result = await svc.toggleKillSwitch(Number(id));

        return ok(result);
    } catch (e) {
        if (e instanceof MediaError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("POST /hq/media-sources/:id/kill-switch error:", e);
        return errors.internal();
    }
}
