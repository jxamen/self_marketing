import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { FaqService } from "@/lib/services/notice/notice.service";
import { faqListQuerySchema } from "@/lib/validators/notice.validator";
import { ok, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/client/faqs — 클라이언트가 속한 총판의 FAQ (read-only) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = faqListQuerySchema.parse(params);
        const svc = new FaqService(db);
        const rows = await svc.listFaqs({ ...query, audience: "client", distributorId, publishedOnly: true });
        return ok(rows);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/faqs error:", e);
        return errors.internal();
    }
}
