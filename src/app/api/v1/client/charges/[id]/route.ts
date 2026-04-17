import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/client/charges/:id — 충전 요청 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const clientId = String(authResult.userId);
        const clientType = authResult.role === "ds_admin" ? "distributor" : "client";

        const svc = new ChargeService(db);
        const result = await svc.getChargeRequest(id, { clientId, clientType });

        if (!result) return errors.notFound("충전 요청");

        return ok(result);
    } catch (e) {
        console.error("GET /client/charges/:id error:", e);
        return errors.internal();
    }
}
