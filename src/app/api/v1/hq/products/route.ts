import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createProductSchema, productListQuerySchema } from "@/lib/validators/product.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/products — 상품 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = productListQuerySchema.parse(params);

        const svc = new ProductService(db);
        const result = await svc.listProducts(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/products error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/products — 상품 등록 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createProductSchema.parse(body);

        const svc = new ProductService(db);
        const product = await svc.createProduct(input, authResult.userId);

        return ok(product, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) {
            return error(e.code, e.message, 400);
        }
        console.error("POST /hq/products error:", e);
        return errors.internal();
    }
}
