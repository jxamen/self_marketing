import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { TaxInvoiceService } from "@/lib/services/charge/tax-invoice.service";
import { requireAuth } from "@/lib/middleware/auth";
import { taxInvoiceListQuerySchema } from "@/lib/validators/charge.validator";
import { paginated, errors } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/client/tax-invoices — 내 세금계산서 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const clientId = String(authResult.userId);

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = taxInvoiceListQuerySchema.parse({
            ...params,
            clientId,
        });

        const svc = new TaxInvoiceService(db);
        const result = await svc.listTaxInvoices(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/tax-invoices error:", e);
        return errors.internal();
    }
}
