import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService, ProductError } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateProductSchema } from "@/lib/validators/product.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/products/:id — 상품 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new ProductService(db);
        const product = await svc.getProductById(Number(id));

        if (!product) return errors.notFound("상품");

        return ok(product);
    } catch (e) {
        console.error("GET /hq/products/:id error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/products/:id — 상품 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateProductSchema.parse(body);

        const svc = new ProductService(db);
        const product = await svc.updateProduct(Number(id), input);

        return ok(product);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ProductError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("PATCH /hq/products/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/products/:id — 상품 삭제 (?hard=1: 완전 삭제, 기본: 비활성화) */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const hard = req.nextUrl.searchParams.get("hard") === "1";
        const svc = new ProductService(db);

        if (hard) {
            await svc.hardDeleteProduct(Number(id));
            return ok({ message: "상품이 삭제되었습니다" });
        }

        await svc.deleteProduct(Number(id));
        return ok({ message: "상품이 비활성화되었습니다" });
    } catch (e) {
        if (e instanceof ProductError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("DELETE /hq/products/:id error:", e);
        return errors.internal();
    }
}
