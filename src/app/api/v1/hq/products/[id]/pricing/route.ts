import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { distributorProducts } from "@/lib/db/schema/products";
import { distributors } from "@/lib/db/schema/distributors";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/products/:id/pricing — 상품별 총판 단가 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const productId = Number(id);

        const rows = await db
            .select({
                id: distributorProducts.id,
                distributorId: distributorProducts.distributorId,
                distributorName: distributors.name,
                distributorStatus: distributors.status,
                salePrice: distributorProducts.salePrice,
                isVisible: distributorProducts.isVisible,
                updatedAt: distributorProducts.updatedAt,
            })
            .from(distributorProducts)
            .leftJoin(distributors, eq(distributors.id, distributorProducts.distributorId))
            .where(eq(distributorProducts.productId, productId))
            .orderBy(distributorProducts.distributorId);

        return ok(rows);
    } catch (e) {
        console.error("GET /hq/products/:id/pricing error:", e);
        return errors.internal();
    }
}
