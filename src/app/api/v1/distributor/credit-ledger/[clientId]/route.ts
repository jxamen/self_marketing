import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { users } from "@/lib/db/schema/auth";
import { ledgerQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ clientId: string }> };

/** GET /api/v1/distributor/credit-ledger/:clientId — 소속 클라이언트 원장 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { clientId } = await params;
        const clientType = req.nextUrl.searchParams.get("clientType") ?? "client";

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        // 소속 검증 (route 레벨 + service defense-in-depth)
        const user = await db.select({ distributorId: users.distributorId }).from(users).where(eq(users.id, Number(clientId))).get();
        if (!user || user.distributorId !== distributorId) return errors.notFound("클라이언트");

        const searchParams = Object.fromEntries(req.nextUrl.searchParams);
        const query = ledgerQuerySchema.parse(searchParams);

        const svc = new CreditService(db);
        const result = await svc.getLedger(clientId, clientType, query, { distributorId });

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/credit-ledger/:clientId error:", e);
        return errors.internal();
    }
}
