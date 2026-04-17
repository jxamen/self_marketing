import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { paginated, errors } from "@/lib/utils/response";
import { z } from "zod";

const querySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
});

/** GET /api/v1/hq/charges/escalated — 에스컬레이션 대상 (3일+ 미처리) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = querySchema.parse(params);

        const svc = new ChargeService(db);
        const result = await svc.listEscalated(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        console.error("GET /hq/charges/escalated error:", e);
        return errors.internal();
    }
}
