import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createOrderSchema, orderListQuerySchema } from "@/lib/validators/order.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";
import { CreditError } from "@/lib/services/charge/credit.service";

/** GET /api/v1/hq/orders — 주문 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = orderListQuerySchema.parse(params);

        const svc = new OrderService(db);
        const result = await svc.listOrders(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/orders error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/orders — 주문 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createOrderSchema.parse(body);

        const svc = new OrderService(db);
        const order = await svc.createOrder(input, String(authResult.userId));

        return ok(order, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof CreditError) return errors.insufficientCredit();
        if (e instanceof OrderError) {
            const statusMap: Record<string, number> = {
                PRODUCT_NOT_FOUND: 404,
                INVALID_QUANTITY: 400,
                INVALID_PRICE: 400,
                MISSING_FIELD: 400,
            };
            return error(e.code, e.message, statusMap[e.code] ?? 400);
        }
        console.error("POST /hq/orders error:", e);
        return errors.internal();
    }
}
