import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { TaxInvoiceService } from "@/lib/services/charge/tax-invoice.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/tax-invoices/:id — 세금계산서 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const svc = new TaxInvoiceService(db);
        const invoice = await svc.getTaxInvoice(id);

        if (!invoice) return errors.notFound("세금계산서");

        return ok(invoice);
    } catch (e) {
        console.error("GET /hq/tax-invoices/:id error:", e);
        return errors.internal();
    }
}
