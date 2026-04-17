import { NextRequest } from "next/server";
import { eq, and, like, sql } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { products, productTypes, distributorProducts, clientProductPrices } from "@/lib/db/schema/products";
import { paginated, errors } from "@/lib/utils/response";
import { z, ZodError } from "zod";

const querySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    productType: z.string().optional(),
    search: z.string().max(100).optional(),
});

/** GET /api/v1/client/products — 총판 상품 목록 (총판 단가) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = querySchema.parse(params);
        const offset = (query.page - 1) * query.perPage;

        const conditions = [
            eq(distributorProducts.distributorId, distributorId),
            eq(distributorProducts.isVisible, 1),
            eq(products.isActive, 1),
        ];
        if (query.productType) conditions.push(eq(products.productType, query.productType));
        if (query.search) conditions.push(like(products.title, `%${query.search}%`));

        const where = and(...conditions);

        const rows = await db
            .select({
                id: products.id,
                title: products.title,
                description: products.description,
                productType: products.productType,
                productTypeName: productTypes.name,
                subTypeCode: products.subTypeCode,
                salePrice: sql<number>`COALESCE(${clientProductPrices.customPrice}, ${distributorProducts.retailPrice}, ${distributorProducts.salePrice})`.as("salePrice"),
                minQuantity: products.minQuantity,
                maxQuantity: products.maxQuantity,
                minDays: products.minDays,
            })
            .from(distributorProducts)
            .innerJoin(products, eq(products.id, distributorProducts.productId))
            .leftJoin(productTypes, eq(productTypes.code, products.productType))
            .leftJoin(clientProductPrices, and(
                eq(clientProductPrices.clientId, authResult.userId),
                eq(clientProductPrices.productId, distributorProducts.productId),
            ))
            .where(where)
            .limit(query.perPage)
            .offset(offset);

        // count 별도 (join 포함 count)
        const countRows = await db
            .select({ id: distributorProducts.id })
            .from(distributorProducts)
            .innerJoin(products, eq(products.id, distributorProducts.productId))
            .where(where);

        return paginated(rows, {
            total: countRows.length,
            page: query.page,
            perPage: query.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/products error:", e);
        return errors.internal();
    }
}
