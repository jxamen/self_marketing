import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService, CreditError } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";

const reverseSchema = z.object({
    entryIds: z.array(z.string().min(1)).min(1, "최소 1개 항목이 필요합니다"),
});

/** POST /api/v1/distributor/credit-ledger/reverse — 원장 역분개 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = reverseSchema.parse(body);

        const svc = new CreditService(db);

        if (input.entryIds.length === 1) {
            await svc.reverseEntry(input.entryIds[0], String(authResult.userId));
            return ok({ message: "역분개 처리되었습니다" });
        }

        const result = await svc.reverseBatch(input.entryIds, String(authResult.userId));
        return ok({ message: `${result.success}건 역분개, ${result.failed}건 실패`, ...result });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof CreditError) return error(e.code, e.message, 400);
        console.error("POST /distributor/credit-ledger/reverse error:", e);
        return errors.internal();
    }
}
