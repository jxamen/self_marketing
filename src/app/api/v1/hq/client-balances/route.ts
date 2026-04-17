import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { balanceListQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/client-balances — 전체 클라이언트 잔액 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = balanceListQuerySchema.parse(params);

        const svc = new CreditService(db);
        const result = await svc.listBalances(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/client-balances error:", e);
        return errors.internal();
    }
}
