import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService, ChargeError } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** PUT /api/v1/distributor/charges/:id/approve — 최종 승인 (잔액 반영) */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const svc = new ChargeService(db);
        const result = await svc.approve(id, String(authResult.userId));

        return ok(result);
    } catch (e) {
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("PUT /distributor/charges/:id/approve error:", e);
        return errors.internal();
    }
}
