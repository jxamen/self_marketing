import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/client/balance — 내 잔액 조회 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const clientId = String(authResult.userId);
        const clientType = authResult.role === "ds_admin" ? "distributor" : "client";

        const svc = new CreditService(db);
        const balance = await svc.getBalance(clientId, clientType);

        return ok(balance);
    } catch (e) {
        console.error("GET /client/balance error:", e);
        return errors.internal();
    }
}
