import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { FaqService } from "@/lib/services/notice/notice.service";
import { faqListQuerySchema } from "@/lib/validators/notice.validator";
import { ok, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/distributor/hq-faqs — 총판이 받는 HQ FAQ (read-only) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = faqListQuerySchema.parse(params);
        const svc = new FaqService(db);
        const rows = await svc.listFaqs({ ...query, audience: "distributor", publishedOnly: true });
        return ok(rows);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/hq-faqs error:", e);
        return errors.internal();
    }
}
