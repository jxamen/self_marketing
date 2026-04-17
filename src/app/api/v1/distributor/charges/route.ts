import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ChargeService } from "@/lib/services/charge/charge.service";
import { paginated, errors } from "@/lib/utils/response";
import { chargeListQuerySchema } from "@/lib/validators/charge.validator";
import { ZodError } from "zod";

/** GET /api/v1/distributor/charges — 소속 클라이언트 충전 요청 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = chargeListQuerySchema.parse(params);

        const svc = new ChargeService(db);
        const result = await svc.listChargeRequests(
            {
                ...query,
                clientType: query.clientType ?? "client",
            },
            { distributorId },
        );

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/charges error:", e);
        return errors.internal();
    }
}
