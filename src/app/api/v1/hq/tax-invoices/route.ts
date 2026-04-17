import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeError } from "@/lib/services/charge/charge.service";
import { TaxInvoiceService } from "@/lib/services/charge/tax-invoice.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createTaxInvoiceSchema, taxInvoiceListQuerySchema } from "@/lib/validators/charge.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/tax-invoices — 세금계산서 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = taxInvoiceListQuerySchema.parse(params);

        const svc = new TaxInvoiceService(db);
        const result = await svc.listTaxInvoices(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/tax-invoices error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/tax-invoices — 세금계산서 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createTaxInvoiceSchema.parse(body);

        const svc = new TaxInvoiceService(db);
        const invoice = await svc.createTaxInvoice(input, String(authResult.userId));

        return ok(invoice, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("POST /hq/tax-invoices error:", e);
        return errors.internal();
    }
}
