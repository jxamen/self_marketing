import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { NoticeService } from "@/lib/services/notice/notice.service";
import { noticeListQuerySchema, createNoticeSchema } from "@/lib/validators/notice.validator";
import { ok, paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/distributor/notices — 총판이 자기 클라이언트용으로 발행한 공지 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = noticeListQuerySchema.parse(params);
        const svc = new NoticeService(db);
        const result = await svc.listNotices({ ...query, audience: "client", distributorId });
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/notices error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/distributor/notices — 총판이 자기 클라이언트용 공지 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = createNoticeSchema.parse(body);
        const svc = new NoticeService(db);
        const created = await svc.createNotice({ ...input, audience: "client", distributorId }, String(auth.userId));
        return ok(created, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("POST /distributor/notices error:", e);
        return errors.internal();
    }
}
