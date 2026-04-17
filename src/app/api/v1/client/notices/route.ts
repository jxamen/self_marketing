import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { NoticeService } from "@/lib/services/notice/notice.service";
import { noticeListQuerySchema } from "@/lib/validators/notice.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/client/notices — 클라이언트가 속한 총판의 공지 (read-only) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = noticeListQuerySchema.parse(params);
        const svc = new NoticeService(db);
        const result = await svc.listNotices({ ...query, audience: "client", distributorId, publishedOnly: true });
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/notices error:", e);
        return errors.internal();
    }
}
