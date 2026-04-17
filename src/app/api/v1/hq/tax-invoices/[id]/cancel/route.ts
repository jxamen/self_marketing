import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeError } from "@/lib/services/charge/charge.service";
import { TaxInvoiceService } from "@/lib/services/charge/tax-invoice.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** PUT /api/v1/hq/tax-invoices/:id/cancel — 세금계산서 취소 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const svc = new TaxInvoiceService(db);
        const result = await svc.cancelTaxInvoice(id);

        return ok(result);
    } catch (e) {
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("PUT /hq/tax-invoices/:id/cancel error:", e);
        return errors.internal();
    }
}
