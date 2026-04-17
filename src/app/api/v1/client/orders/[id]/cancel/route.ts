import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { ok, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

const cancelSchema = z.object({
    reason: z.string().min(1).max(500),
});

/** POST /api/v1/client/orders/:id/cancel — 내 주문 취소 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = cancelSchema.parse(body);

        const svc = new OrderService(db);

        // 본인 주문 확인
        const order = await svc.getOrderById(Number(id));
        if (!order) return errors.notFound("주문");
        if (order.clientId !== String(authResult.userId)) return errors.forbidden();

        // 클라이언트는 pending/reserved만 취소 가능
        if (order.status !== "pending" && order.status !== "reserved") {
            return error("INVALID_STATUS", "대기 또는 예약 상태의 주문만 취소할 수 있습니다", 400);
        }

        const result = await svc.cancelOrder(Number(id), input, String(authResult.userId));
        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        console.error("POST /client/orders/:id/cancel error:", e);
        return errors.internal();
    }
}
