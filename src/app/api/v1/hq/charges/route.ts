import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { chargeListQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/charges — 충전 요청 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = chargeListQuerySchema.parse(params);

        const svc = new ChargeService(db);
        const result = await svc.listChargeRequests(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/charges error:", e);
        return errors.internal();
    }
}
