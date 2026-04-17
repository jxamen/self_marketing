import { NextRequest } from "next/server";
import { eq, and } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { clientProductPrices, distributorProducts, products, productTypes, productSubTypes } from "@/lib/db/schema/products";
import { users } from "@/lib/db/schema/auth";
import { ok, errors } from "@/lib/utils/response";
import { z, ZodError } from "zod";

/** GET /api/v1/distributor/client-prices?clientId=8 — 특정 클라이언트의 상품별 단가 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const clientId = req.nextUrl.searchParams.get("clientId");
        if (!clientId) return errors.badRequest("clientId가 필요합니다");

        // 소속 확인
        const client = await db.select({ id: users.id }).from(users)
            .where(and(eq(users.id, Number(clientId)), eq(users.distributorId, distributorId)))
            .get();
        if (!client) return errors.forbidden();

        const rows = await db
            .select({
                productId: distributorProducts.productId,
                productTitle: products.title,
                productType: products.productType,
                productTypeName: productTypes.name,
                subTypeCode: products.subTypeCode,
                subTypeName: productSubTypes.name,
                salePrice: distributorProducts.salePrice,
                retailPrice: distributorProducts.retailPrice,
                customPrice: clientProductPrices.customPrice,
            })
            .from(distributorProducts)
            .innerJoin(products, eq(products.id, distributorProducts.productId))
            .leftJoin(productTypes, eq(productTypes.code, products.productType))
            .leftJoin(productSubTypes, eq(productSubTypes.code, products.subTypeCode))
            .leftJoin(clientProductPrices, and(
                eq(clientProductPrices.clientId, Number(clientId)),
                eq(clientProductPrices.productId, distributorProducts.productId),
            ))
            .where(and(
                eq(distributorProducts.distributorId, distributorId),
                eq(distributorProducts.isVisible, 1),
                eq(products.isActive, 1),
            ));

        return ok(rows);
    } catch (e) {
        console.error("GET /distributor/client-prices error:", e);
        return errors.internal();
    }
}

const upsertSchema = z.object({
    clientId: z.number().int().positive(),
    productId: z.number().int().positive(),
    customPrice: z.number().positive("단가는 양수여야 합니다"),
});

/** PUT /api/v1/distributor/client-prices — 회원별 단가 설정 */
export async function PUT(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = upsertSchema.parse(body);

        // 소속 확인
        const client = await db.select({ id: users.id }).from(users)
            .where(and(eq(users.id, input.clientId), eq(users.distributorId, distributorId)))
            .get();
        if (!client) return errors.forbidden();

        // 매입가 확인
        const dp = await db.select({ salePrice: distributorProducts.salePrice }).from(distributorProducts)
            .where(and(eq(distributorProducts.distributorId, distributorId), eq(distributorProducts.productId, input.productId)))
            .get();
        if (!dp) return errors.notFound("상품");

        if (input.customPrice < dp.salePrice) {
            return errors.badRequest(`단가는 매입가(${dp.salePrice}원) 이상이어야 합니다`);
        }

        const now = new Date().toISOString();
        await db.insert(clientProductPrices)
            .values({
                clientId: input.clientId,
                productId: input.productId,
                customPrice: input.customPrice,
                createdAt: now,
                updatedAt: now,
            })
            .onConflictDoUpdate({
                target: [clientProductPrices.clientId, clientProductPrices.productId],
                set: { customPrice: input.customPrice, updatedAt: now },
            });

        return ok({ message: "단가가 설정되었습니다" });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("PUT /distributor/client-prices error:", e);
        return errors.internal();
    }
}

const deleteSchema = z.object({
    clientId: z.number().int().positive(),
    productId: z.number().int().positive(),
});

/** DELETE /api/v1/distributor/client-prices — 회원별 단가 삭제 (총판 기본가로 복원) */
export async function DELETE(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = deleteSchema.parse(body);

        await db.delete(clientProductPrices)
            .where(and(
                eq(clientProductPrices.clientId, input.clientId),
                eq(clientProductPrices.productId, input.productId),
            ));

        return ok({ message: "회원별 단가가 삭제되었습니다" });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("DELETE /distributor/client-prices error:", e);
        return errors.internal();
    }
}
