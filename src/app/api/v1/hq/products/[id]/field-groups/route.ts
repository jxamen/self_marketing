import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createFieldGroupSchema, reorderFieldGroupsSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/products/:id/field-groups — 상품 동적 필드 그룹 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new ProductService(db);
        const groups = await svc.listFieldGroups(Number(id));
        return ok(groups);
    } catch (e) {
        console.error("GET /hq/products/:id/field-groups error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/products/:id/field-groups — 새 그룹 생성 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = createFieldGroupSchema.parse(body);

        const svc = new ProductService(db);
        const group = await svc.createFieldGroup(Number(id), input);
        return ok(group, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) {
            const status = e.code === "CODE_EXISTS" ? 409 : 400;
            return error(e.code, e.message, status);
        }
        console.error("POST /hq/products/:id/field-groups error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/products/:id/field-groups — 그룹 순서 일괄 변경 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = reorderFieldGroupsSchema.parse(body);

        const svc = new ProductService(db);
        const groups = await svc.reorderFieldGroups(Number(id), input.order);
        return ok(groups);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) return error(e.code, e.message, 400);
        console.error("PATCH /hq/products/:id/field-groups error:", e);
        return errors.internal();
    }
}
