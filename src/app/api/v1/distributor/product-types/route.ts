import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ProductService } from "@/lib/services/product/product.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/distributor/product-types — 상품 유형 목록 (읽기 전용) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;
        const svc = new ProductService(db);
        return ok(await svc.listProductTypes());
    } catch (e) {
        console.error("GET /distributor/product-types error:", e);
        return errors.internal();
    }
}
