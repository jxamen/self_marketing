import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createSubTypeSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/sub-types?productType=REWARD — 세부 유형 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const productType = req.nextUrl.searchParams.get("productType") ?? undefined;
        const svc = new ProductService(db);
        const subTypes = await svc.listSubTypes(productType);

        return ok(subTypes);
    } catch (e) {
        console.error("GET /hq/sub-types error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/sub-types — 세부 유형 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createSubTypeSchema.parse(body);

        const svc = new ProductService(db);
        const subType = await svc.createSubType(input);

        return ok(subType, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) return error(e.code, e.message, 409);
        console.error("POST /hq/sub-types error:", e);
        return errors.internal();
    }
}
