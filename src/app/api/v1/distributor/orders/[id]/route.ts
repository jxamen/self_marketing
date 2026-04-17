import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { OrderService } from "@/lib/services/order/order.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/distributor/orders/:id — 주문 상세 (총판 스코프) */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const svc = new OrderService(db);
        const order = await svc.getOrderById(Number(id));

        if (!order) return errors.notFound("주문");

        // 총판 스코프 검증: 자신의 총판 소속 주문만 조회
        if (order.distributorId !== distributorId) return errors.notFound("주문");

        return ok(order);
    } catch (e) {
        console.error("GET /distributor/orders/:id error:", e);
        return errors.internal();
    }
}
