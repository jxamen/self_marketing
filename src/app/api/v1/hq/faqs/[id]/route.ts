import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { FaqService, NoticeError } from "@/lib/services/notice/notice.service";
import { updateFaqSchema } from "@/lib/validators/notice.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;
        const { id } = await params;
        const svc = new FaqService(db);
        const row = await svc.getFaq(Number(id));
        if (!row || row.audience !== "distributor") return errors.notFound("FAQ");
        return ok(row);
    } catch (e) {
        console.error("GET /hq/faqs/:id error:", e);
        return errors.internal();
    }
}

export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;
        const { id } = await params;
        const body = await req.json();
        const input = updateFaqSchema.parse(body);
        const svc = new FaqService(db);
        const existing = await svc.getFaq(Number(id));
        if (!existing || existing.audience !== "distributor") return errors.notFound("FAQ");
        const row = await svc.updateFaq(Number(id), input);
        return ok(row);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        console.error("PATCH /hq/faqs/:id error:", e);
        return errors.internal();
    }
}

export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;
        const { id } = await params;
        const svc = new FaqService(db);
        const existing = await svc.getFaq(Number(id));
        if (!existing || existing.audience !== "distributor") return errors.notFound("FAQ");
        await svc.deleteFaq(Number(id));
        return ok({ deleted: true });
    } catch (e) {
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        console.error("DELETE /hq/faqs/:id error:", e);
        return errors.internal();
    }
}
