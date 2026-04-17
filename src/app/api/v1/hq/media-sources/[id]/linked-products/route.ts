import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/media-sources/:id/linked-products — 매체에 연결된 상품 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MediaService(db);
        const rows = await svc.listLinkedProductsByMedia(Number(id));

        return ok(rows);
    } catch (e) {
        console.error("GET /hq/media-sources/:id/linked-products error:", e);
        return errors.internal();
    }
}
