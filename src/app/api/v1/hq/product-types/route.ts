import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";

const createSchema = z.object({
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만"),
    name: z.string().min(1).max(50),
    description: z.string().max(200).optional(),
    hasFulfillment: z.number().int().min(0).max(1).default(0),
    sortOrder: z.number().int().min(0).default(0),
});

export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;
        const svc = new ProductService(db);
        return ok(await svc.listProductTypes());
    } catch (e) {
        console.error("GET /hq/product-types error:", e);
        return errors.internal();
    }
}

export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;
        const body = await req.json();
        const input = createSchema.parse(body);
        const svc = new ProductService(db);
        return ok(await svc.createProductType(input), 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) return error(e.code, e.message, 409);
        console.error("POST /hq/product-types error:", e);
        return errors.internal();
    }
}
