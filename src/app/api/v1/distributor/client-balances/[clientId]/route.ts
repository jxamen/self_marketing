import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { users } from "@/lib/db/schema/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ clientId: string }> };

/** GET /api/v1/distributor/client-balances/:clientId — 소속 클라이언트 잔액 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { clientId } = await params;
        const clientType = req.nextUrl.searchParams.get("clientType") ?? "client";

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        // 소속 검증
        const user = await db.select({ distributorId: users.distributorId }).from(users).where(eq(users.id, Number(clientId))).get();
        if (!user || user.distributorId !== distributorId) return errors.notFound("클라이언트");

        const svc = new CreditService(db);
        const balance = await svc.getBalance(clientId, clientType);

        return ok(balance);
    } catch (e) {
        console.error("GET /distributor/client-balances/:clientId error:", e);
        return errors.internal();
    }
}
