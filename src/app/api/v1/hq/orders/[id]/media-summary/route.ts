import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/orders/:id/media-summary — 주문의 매체별 allocation + 진행/비용 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MediaService(db);
        const rows = await svc.getOrderMediaSummary(Number(id));
        return ok(rows);
    } catch (e) {
        console.error("GET /hq/orders/:id/media-summary error:", e);
        return errors.internal();
    }
}
