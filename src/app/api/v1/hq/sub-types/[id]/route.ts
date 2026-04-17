import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateSubTypeSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/v1/hq/sub-types/:id — 세부 유형 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateSubTypeSchema.parse(body);

        const svc = new ProductService(db);
        const subType = await svc.updateSubType(Number(id), input);

        return ok(subType);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) {
            return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        }
        console.error("PATCH /hq/sub-types/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/sub-types/:id — 세부 유형 비활성화 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new ProductService(db);
        await svc.deleteSubType(Number(id));

        return ok({ message: "세부 유형이 비활성화되었습니다" });
    } catch (e) {
        if (e instanceof ProductError) {
            return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        }
        console.error("DELETE /hq/sub-types/:id error:", e);
        return errors.internal();
    }
}
