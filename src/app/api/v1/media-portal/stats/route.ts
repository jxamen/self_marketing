import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MediaPortalService } from "@/lib/services/media/media-portal.service";
import { ok, errors } from "@/lib/utils/response";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * GET /api/v1/media-portal/stats?from=YYYY-MM-DD&to=YYYY-MM-DD
 * 본인 매체의 참여/정산 집계 (요약 + 일별)
 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["media_user"]);
        if (auth instanceof Response) return auth;

        const svc = new MediaPortalService(db);
        const media = await svc.getMyMedia(auth.userId, auth.scope.mediaId);
        if (!media) return errors.notFound("매체");
        const mediaId = media.id;

        const url = new URL(req.url);
        const today = new Date().toISOString().slice(0, 10);
        const defaultFrom = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
        const from = url.searchParams.get("from") ?? defaultFrom;
        const to = url.searchParams.get("to") ?? today;

        if (!DATE_RE.test(from) || !DATE_RE.test(to)) {
            return errors.badRequest("날짜 형식 오류 (YYYY-MM-DD)");
        }
        if (from > to) return errors.badRequest("시작일이 종료일보다 늦습니다");

        const [summary, daily] = await Promise.all([
            svc.getSummary(mediaId, from, to),
            svc.getDailyStats(mediaId, from, to),
        ]);

        return ok({ from, to, summary, daily });
    } catch (e) {
        console.error("GET /media-portal/stats error:", e);
        return errors.internal();
    }
}
