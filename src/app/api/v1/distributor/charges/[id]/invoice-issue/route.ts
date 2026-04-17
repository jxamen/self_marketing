import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService, ChargeError } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { invoiceIssueSchema } from "@/lib/validators/charge.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** PUT /api/v1/distributor/charges/:id/invoice-issue — 계산서 발행 연결 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = invoiceIssueSchema.parse(body);

        const svc = new ChargeService(db);
        const result = await svc.issueInvoice(id, input.invoiceId, String(authResult.userId));

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("PUT /distributor/charges/:id/invoice-issue error:", e);
        return errors.internal();
    }
}
