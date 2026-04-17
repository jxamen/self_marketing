import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { OrderService } from "@/lib/services/order/order.service";
import { ok, errors } from "@/lib/utils/response";

const schema = z.object({
    orderIds: z.array(z.number().int().positive()).min(1).max(500),
});

/** POST /api/v1/hq/orders/bulk-approve — 선택된 pending 주문 일괄 승인 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const body = await req.json();
        const input = schema.parse(body);

        const svc = new OrderService(db);
        const result = await svc.bulkApprove(input.orderIds);
        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("POST /hq/orders/bulk-approve error:", e);
        return errors.internal();
    }
}
