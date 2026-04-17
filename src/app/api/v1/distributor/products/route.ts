import { NextRequest } from "next/server";
import { eq, and } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { DistributorService } from "@/lib/services/distributor/distributor.service";
import { distributorProducts } from "@/lib/db/schema/products";
import { ok, errors } from "@/lib/utils/response";
import { z, ZodError } from "zod";

/** GET /api/v1/distributor/products — 총판 상품 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const svc = new DistributorService(db);
        const products = await svc.listDistributorProducts(distributorId);

        return ok(products);
    } catch (e) {
        console.error("GET /distributor/products error:", e);
        return errors.internal();
    }
}

const updateSchema = z.object({
    productId: z.number().int().positive(),
    retailPrice: z.number().positive("판매가는 양수여야 합니다"),
});

/** PATCH /api/v1/distributor/products — 판매가 수정 */
export async function PATCH(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = updateSchema.parse(body);

        // 매입가 확인
        const dp = await db.select()
            .from(distributorProducts)
            .where(and(
                eq(distributorProducts.distributorId, distributorId),
                eq(distributorProducts.productId, input.productId),
            ))
            .get();

        if (!dp) return errors.notFound("상품");

        if (input.retailPrice < dp.salePrice) {
            return errors.badRequest(`판매가는 매입가(${dp.salePrice}원) 이상이어야 합니다`);
        }

        await db.update(distributorProducts)
            .set({
                retailPrice: input.retailPrice,
                updatedAt: new Date().toISOString(),
            })
            .where(eq(distributorProducts.id, dp.id));

        return ok({ message: "판매가가 수정되었습니다" });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("PATCH /distributor/products error:", e);
        return errors.internal();
    }
}
