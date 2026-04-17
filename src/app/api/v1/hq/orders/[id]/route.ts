import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateOrderSchema } from "@/lib/validators/order.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/orders/:id — 주문 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new OrderService(db);
        const order = await svc.getOrderById(Number(id));

        if (!order) return errors.notFound("주문");

        return ok(order);
    } catch (e) {
        console.error("GET /hq/orders/:id error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/orders/:id — 주문 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateOrderSchema.parse(body);

        const svc = new OrderService(db);
        const result = await svc.updateOrder(Number(id), input);

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        console.error("PATCH /hq/orders/:id error:", e);
        return errors.internal();
    }
}
