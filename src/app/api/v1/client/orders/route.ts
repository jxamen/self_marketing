import { NextRequest } from "next/server";
import { eq, and } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { distributorProducts, clientProductPrices } from "@/lib/db/schema/products";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { CreditError } from "@/lib/services/charge/credit.service";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";
import { ORDER_STATUSES } from "@/lib/db/schema/orders";

const listQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(ORDER_STATUSES).optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    search: z.string().max(100).optional(),
});

const createSchema = z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1),
    fieldValues: z.record(z.string(), z.string()).optional(),
});

/** GET /api/v1/client/orders — 내 주문 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = listQuerySchema.parse(params);

        const svc = new OrderService(db);
        const result = await svc.listOrders({
            ...query,
            clientId: String(authResult.userId),
            distributorId: authResult.scope.distributorId,
        });

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/orders error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/client/orders — 주문 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = createSchema.parse(body);

        // 총판 단가 조회 (서버에서 결정 — 클라이언트가 가격을 보내지 않음)
        const dp = await db
            .select({ salePrice: distributorProducts.salePrice, retailPrice: distributorProducts.retailPrice })
            .from(distributorProducts)
            .where(and(
                eq(distributorProducts.distributorId, distributorId),
                eq(distributorProducts.productId, input.productId),
                eq(distributorProducts.isVisible, 1),
            ))
            .get();

        if (!dp) return error("PRODUCT_NOT_AVAILABLE", "판매 중인 상품이 아닙니다", 400);

        // 회원별 단가 확인
        const cpp = await db
            .select({ customPrice: clientProductPrices.customPrice })
            .from(clientProductPrices)
            .where(and(eq(clientProductPrices.clientId, authResult.userId), eq(clientProductPrices.productId, input.productId)))
            .get();

        const unitPrice = cpp?.customPrice ?? dp.retailPrice ?? dp.salePrice;

        const svc = new OrderService(db);
        const order = await svc.createOrder(
            {
                distributorId,
                clientId: String(authResult.userId),
                productId: input.productId,
                quantity: input.quantity,
                unitPrice,
                track: "standard",
                fieldValues: input.fieldValues,
            },
            String(authResult.userId),
        );

        return ok(order, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        if (e instanceof CreditError) return errors.insufficientCredit();
        console.error("POST /client/orders error:", e);
        return errors.internal();
    }
}
