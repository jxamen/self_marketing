import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { CreditService, CreditError } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { users } from "@/lib/db/schema/auth";
import { creditAdjustSchema } from "@/lib/validators/charge.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** POST /api/v1/distributor/credit-ledger/adjust — 소속 클라이언트 수동 잔액 조정 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = creditAdjustSchema.parse(body);

        // 소속 검증
        const user = await db.select({ distributorId: users.distributorId }).from(users).where(eq(users.id, Number(input.clientId))).get();
        if (!user || user.distributorId !== distributorId) return error("NOT_FOUND", "소속 클라이언트를 찾을 수 없습니다", 404);

        const svc = new CreditService(db);
        await svc.adjust(input, String(authResult.userId));

        const balance = await svc.getBalance(input.clientId, input.clientType);
        return ok(balance);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof CreditError) return error(e.code, e.message, 400);
        console.error("POST /distributor/credit-ledger/adjust error:", e);
        return errors.internal();
    }
}
