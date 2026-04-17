import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { OrderService, OrderError } from "@/lib/services/order/order.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";
import { z, ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

const updateStatusSchema = z.object({
    status: z.enum(["reserved", "running", "completed"]),
});

/** PATCH /api/v1/hq/orders/:id/status — 주문 상태 변경 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateStatusSchema.parse(body);

        const svc = new OrderService(db);
        const order = await svc.updateStatus(Number(id), input.status);

        return ok(order);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) {
            const statusMap: Record<string, number> = {
                NOT_FOUND: 404,
                ALREADY_CANCELED: 409,
                INVALID_STATUS: 409,
            };
            return error(e.code, e.message, statusMap[e.code] ?? 400);
        }
        console.error("PATCH /hq/orders/:id/status error:", e);
        return errors.internal();
    }
}
