import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/hq/media-sources/settlement?mediaId=&from=&to= — 매체별 정산 집계 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const url = new URL(req.url);
        const mediaIdStr = url.searchParams.get("mediaId");
        const from = url.searchParams.get("from") ?? undefined;
        const to = url.searchParams.get("to") ?? undefined;

        const svc = new MediaService(db);
        const rows = await svc.getMediaSettlement({
            mediaId: mediaIdStr ? Number(mediaIdStr) : undefined,
            from,
            to,
        });
        return ok(rows);
    } catch (e) {
        console.error("GET /hq/media-sources/settlement error:", e);
        return errors.internal();
    }
}
