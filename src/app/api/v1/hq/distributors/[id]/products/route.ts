import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { DistributorService, DistributorError } from "@/lib/services/distributor/distributor.service";
import { requireAuth } from "@/lib/middleware/auth";
import { setDistributorProductsSchema } from "@/lib/validators/distributor.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/distributors/:id/products — 총판 상품 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new DistributorService(db);
        const products = await svc.listDistributorProducts(Number(id));

        return ok(products);
    } catch (e) {
        console.error("GET /hq/distributors/:id/products error:", e);
        return errors.internal();
    }
}

/** PUT /api/v1/hq/distributors/:id/products — 총판 상품 일괄 설정 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = setDistributorProductsSchema.parse(body);

        const svc = new DistributorService(db);
        const results = [];
        for (const p of input.products) {
            const result = await svc.setDistributorProduct(Number(id), p);
            results.push(result);
        }

        return ok(results);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof DistributorError) {
            return error(e.code, e.message, 400);
        }
        console.error("PUT /hq/distributors/:id/products error:", e);
        return errors.internal();
    }
}
