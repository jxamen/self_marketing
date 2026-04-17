import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ clientId: string }> };

/** GET /api/v1/hq/client-balances/:clientId — 특정 클라이언트 잔액 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { clientId } = await params;
        const clientType = req.nextUrl.searchParams.get("clientType") ?? "client";

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const svc = new CreditService(db);
        const balance = await svc.getBalance(clientId, clientType);

        return ok(balance);
    } catch (e) {
        console.error("GET /hq/client-balances/:clientId error:", e);
        return errors.internal();
    }
}
