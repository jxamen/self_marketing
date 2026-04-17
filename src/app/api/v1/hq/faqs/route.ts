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
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = faqListQuerySchema.parse(params);
        const svc = new FaqService(db);
        const rows = await svc.listFaqs({ ...query, audience: "distributor" });
        return ok(rows);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/faqs error:", e);
        return errors.internal();
    }
}

export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const body = await req.json();
        const input = createFaqSchema.parse(body);
        const svc = new FaqService(db);
        const created = await svc.createFaq({ ...input, audience: "distributor" });
        return ok(created, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("POST /hq/faqs error:", e);
        return errors.internal();
    }
}
