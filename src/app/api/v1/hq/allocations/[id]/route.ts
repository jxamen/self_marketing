import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { OrderError } from "@/lib/services/order/order.service";
import { OrderAllocationService } from "@/lib/services/order/order-allocation.service";
import { ok, errors, error } from "@/lib/utils/response";

const updateSchema = z.object({
    dailyQuantity: z.number().int().min(0).optional(),
    allocatedQuantity: z.number().int().min(0).optional(),
    unitCost: z.number().min(0).optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
    isActive: z.number().int().min(0).max(1).optional(),
    weight: z.number().int().min(0).max(100).optional(),
});

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/v1/hq/allocations/:id — 세부 주문서 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const body = await req.json();
        const input = updateSchema.parse(body);

        const svc = new OrderAllocationService(db);
        const result = await svc.updateAllocation(Number(id), input);
        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        console.error("PATCH /hq/allocations/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/allocations/:id — 세부 주문서 삭제 (참여 없을 때만) */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const svc = new OrderAllocationService(db);
        const result = await svc.deleteAllocation(Number(id));
        return ok(result);
    } catch (e) {
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        console.error("DELETE /hq/allocations/:id error:", e);
        return errors.internal();
    }
}
