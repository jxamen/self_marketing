import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { NoticeService } from "@/lib/services/notice/notice.service";
import { noticeListQuerySchema } from "@/lib/validators/notice.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/distributor/hq-notices — 총판이 받는 HQ 공지 (read-only) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = noticeListQuerySchema.parse(params);
        const svc = new NoticeService(db);
        const result = await svc.listNotices({ ...query, audience: "distributor", publishedOnly: true });
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/hq-notices error:", e);
        return errors.internal();
    }
}
