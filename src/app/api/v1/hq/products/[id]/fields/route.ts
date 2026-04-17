import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateProductFieldsSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/products/:id/fields — 상품 필드 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new ProductService(db);
        const fields = await svc.getProductFields(Number(id));

        return ok(fields);
    } catch (e) {
        console.error("GET /hq/products/:id/fields error:", e);
        return errors.internal();
    }
}

/** PUT /api/v1/hq/products/:id/fields — 상품 필드 전체 교체 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateProductFieldsSchema.parse(body);

        const svc = new ProductService(db);
        const fields = await svc.replaceProductFields(Number(id), input.fields);

        return ok(fields);
    } catch (e) {
        if (e instanceof ZodError) {
            const issue = e.issues[0];
            const path = issue.path.join(".");
            console.error("PUT /hq/products/:id/fields zod error:", JSON.stringify(e.issues, null, 2));
            return errors.badRequest(`[${path}] ${issue.message}`);
        }
        if (e instanceof ProductError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("PUT /hq/products/:id/fields error:", e);
        return errors.internal();
    }
}
