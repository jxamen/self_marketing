import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/distributor/balance — 총판 자신의 잔액 조회 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const svc = new CreditService(db);
        const balance = await svc.getBalance(String(distributorId), "distributor");

        return ok({
            available: balance.available,
            totalCharged: balance.totalCharged,
            totalUsed: balance.totalUsed,
            totalRefunded: balance.totalRefunded,
        });
    } catch (e) {
        console.error("GET /distributor/balance error:", e);
        return errors.internal();
    }
}
