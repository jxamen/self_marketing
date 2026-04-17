import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateFieldGroupSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string; groupId: string }> };

/** PATCH /api/v1/hq/products/:id/field-groups/:groupId — 그룹 수정 (이름, 설명, sortOrder) */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { groupId } = await params;
        const body = await req.json();
        const input = updateFieldGroupSchema.parse(body);

        const svc = new ProductService(db);
        const group = await svc.updateFieldGroup(Number(groupId), input);
        return ok(group);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("PATCH /hq/products/:id/field-groups/:groupId error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/products/:id/field-groups/:groupId — 그룹 삭제 (시스템 그룹 불가) */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { groupId } = await params;
        const svc = new ProductService(db);
        const result = await svc.deleteFieldGroup(Number(groupId));
        return ok(result);
    } catch (e) {
        if (e instanceof ProductError) {
            const status = e.code === "NOT_FOUND" ? 404 : e.code === "SYSTEM_GROUP" ? 403 : 400;
            return error(e.code, e.message, status);
        }
        console.error("DELETE /hq/products/:id/field-groups/:groupId error:", e);
        return errors.internal();
    }
}
