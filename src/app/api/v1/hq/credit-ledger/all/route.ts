import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { CreditService } from "@/lib/services/charge/credit.service";
import { requireAuth } from "@/lib/middleware/auth";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";
import { z } from "zod";
import { LEDGER_TYPES, CLIENT_TYPES } from "@/lib/db/schema/charge";

const allLedgerQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    type: z.enum(LEDGER_TYPES).optional(),
    clientType: z.enum(CLIENT_TYPES).optional(),
    search: z.string().max(100).optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
});

/** GET /api/v1/hq/credit-ledger/all — 전체 원장 조회 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const searchParams = Object.fromEntries(req.nextUrl.searchParams);
        const query = allLedgerQuerySchema.parse(searchParams);

        const svc = new CreditService(db);
        const result = await svc.listAllLedger(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/credit-ledger/all error:", e);
        return errors.internal();
    }
}
