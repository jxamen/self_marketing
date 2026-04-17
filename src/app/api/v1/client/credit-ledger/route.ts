import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ledgerQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/client/credit-ledger — 내 크레딧 내역 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const clientId = String(authResult.userId);
        const clientType = authResult.role === "ds_admin" ? "distributor" : "client";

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
        console.error("GET /client/credit-ledger error:", e);
        return errors.internal();
    }
}
