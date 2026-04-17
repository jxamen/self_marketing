import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { FaqService } from "@/lib/services/notice/notice.service";
import { faqListQuerySchema, createFaqSchema } from "@/lib/validators/notice.validator";
import { ok, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = faqListQuerySchema.parse(params);
        const svc = new FaqService(db);
        const rows = await svc.listFaqs({ ...query, audience: "client", distributorId });
        return ok(rows);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/faqs error:", e);
        return errors.internal();
    }
}

export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = createFaqSchema.parse(body);
        const svc = new FaqService(db);
        const created = await svc.createFaq({ ...input, audience: "client", distributorId });
        return ok(created, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("POST /distributor/faqs error:", e);
        return errors.internal();
    }
}
