import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService, CreditError } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { creditAdjustSchema } from "@/lib/validators/charge.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** POST /api/v1/hq/credit-ledger/adjust — 수동 잔액 조정 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = creditAdjustSchema.parse(body);

        const svc = new CreditService(db);
        await svc.adjust(input, String(authResult.userId));

        const balance = await svc.getBalance(input.clientId, input.clientType);
        return ok(balance);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof CreditError) return error(e.code, e.message, 400);
        console.error("POST /hq/credit-ledger/adjust error:", e);
        return errors.internal();
    }
}
