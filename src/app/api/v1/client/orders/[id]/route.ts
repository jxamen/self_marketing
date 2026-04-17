import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { OrderService } from "@/lib/services/order/order.service";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/client/orders/:id — 주문 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new OrderService(db);
        const order = await svc.getOrderById(Number(id));

        if (!order) return errors.notFound("주문");

        // 본인 주문만 조회 가능
        if (order.clientId !== String(authResult.userId)) {
            return errors.forbidden();
        }

        return ok(order);
    } catch (e) {
        console.error("GET /client/orders/:id error:", e);
        return errors.internal();
    }
}
