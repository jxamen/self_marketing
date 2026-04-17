import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MediaPortalService } from "@/lib/services/media/media-portal.service";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/media-portal/me — 로그인 유저의 매체 정보 + 자격증명 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["media_user"]);
        if (auth instanceof Response) return auth;

        const svc = new MediaPortalService(db);
        const media = await svc.getMyMedia(auth.userId, auth.scope.mediaId);
        if (!media) return errors.notFound("매체");

        return ok(media);
    } catch (e) {
        console.error("GET /media-portal/me error:", e);
        return errors.internal();
    }
}
