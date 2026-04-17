import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService, ChargeError } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { cancelChargeSchema } from "@/lib/validators/charge.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** PUT /api/v1/hq/charges/:id/cancel — 충전 취소 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = cancelChargeSchema.parse(body);

        const svc = new ChargeService(db);
        const result = await svc.cancel(id, input.reason, String(authResult.userId));

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("PUT /hq/charges/:id/cancel error:", e);
        return errors.internal();
    }
}
