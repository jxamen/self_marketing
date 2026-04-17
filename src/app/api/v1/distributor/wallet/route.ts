import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { CreditService } from "@/lib/services/charge/credit.service";
import { ok, paginated, errors } from "@/lib/utils/response";
import { ledgerQuerySchema } from "@/lib/validators/charge.validator";
import { ZodError } from "zod";

/** GET /api/v1/distributor/wallet — 소속 클라이언트 원장 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const mode = req.nextUrl.searchParams.get("mode");

        const svc = new CreditService(db);

        if (mode === "balance") {
            const userId = String(authResult.userId);
            const balance = await svc.getBalance(userId, "distributor");
            return ok(balance);
        }

        // 소속 클라이언트 전체 원장 조회
        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = ledgerQuerySchema.parse(params);
        const result = await svc.listAllLedger({ ...query, distributorId });

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/wallet error:", e);
        return errors.internal();
    }
}
