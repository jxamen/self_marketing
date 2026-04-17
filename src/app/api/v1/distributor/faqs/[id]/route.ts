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
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const svc = new FaqService(db);
        await svc.assertOwnedByDistributor(Number(id), distributorId);
        const row = await svc.getFaq(Number(id));
        return ok(row);
    } catch (e) {
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 403);
        console.error("GET /distributor/faqs/:id error:", e);
        return errors.internal();
    }
}

export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const body = await req.json();
        const input = updateFaqSchema.parse(body);
        const svc = new FaqService(db);
        await svc.assertOwnedByDistributor(Number(id), distributorId);
        const row = await svc.updateFaq(Number(id), input);
        return ok(row);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 403);
        console.error("PATCH /distributor/faqs/:id error:", e);
        return errors.internal();
    }
}

export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const svc = new FaqService(db);
        await svc.assertOwnedByDistributor(Number(id), distributorId);
        await svc.deleteFaq(Number(id));
        return ok({ deleted: true });
    } catch (e) {
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 403);
        console.error("DELETE /distributor/faqs/:id error:", e);
        return errors.internal();
    }
}
