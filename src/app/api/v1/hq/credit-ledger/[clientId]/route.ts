import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ledgerQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ clientId: string }> };

/** GET /api/v1/hq/credit-ledger/:clientId — 클라이언트 원장 조회 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { clientId } = await params;
        const clientType = req.nextUrl.searchParams.get("clientType") ?? "client";

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const searchParams = Object.fromEntries(req.nextUrl.searchParams);
        const query = ledgerQuerySchema.parse(searchParams);

        const svc = new CreditService(db);
        const result = await svc.getLedger(clientId, clientType, query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/credit-ledger/:clientId error:", e);
        return errors.internal();
    }
}
