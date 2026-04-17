import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

const updateSchema = z.object({
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만").optional(),
    name: z.string().min(1).max(50).optional(),
    description: z.string().max(200).nullable().optional(),
    hasFulfillment: z.number().int().min(0).max(1).optional(),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.number().int().min(0).max(1).optional(),
});

export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;
        const { id } = await params;
        const body = await req.json();
        const input = updateSchema.parse(body);
        const svc = new ProductService(db);
        return ok(await svc.updateProductType(Number(id), input));
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        console.error("PATCH /hq/product-types/:id error:", e);
        return errors.internal();
    }
}

export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;
        const { id } = await params;
        const svc = new ProductService(db);
        await svc.deleteProductType(Number(id));
        return ok({ message: "상품 유형이 비활성화되었습니다" });
    } catch (e) {
        if (e instanceof ProductError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        console.error("DELETE /hq/product-types/:id error:", e);
        return errors.internal();
    }
}
