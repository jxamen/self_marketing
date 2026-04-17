import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { requireAuth } from "@/lib/middleware/auth";
import { cancelOrderSchema } from "@/lib/validators/order.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** POST /api/v1/hq/orders/:id/cancel — 주문 취소 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = cancelOrderSchema.parse(body);

        const svc = new OrderService(db);
        const order = await svc.cancelOrder(Number(id), input, String(authResult.userId));

        return ok(order);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) {
            const statusMap: Record<string, number> = {
                NOT_FOUND: 404,
                ALREADY_CANCELED: 409,
                ALREADY_COMPLETED: 409,
            };
            return error(e.code, e.message, statusMap[e.code] ?? 400);
        }
        console.error("POST /hq/orders/:id/cancel error:", e);
        return errors.internal();
    }
}
