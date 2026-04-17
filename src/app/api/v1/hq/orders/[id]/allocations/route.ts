import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { OrderError } from "@/lib/services/order/order.service";
import { OrderAllocationService } from "@/lib/services/order/order-allocation.service";
import { ok, errors, error } from "@/lib/utils/response";

const createSchema = z.object({
    mediaId: z.number().int().positive(),
    weight: z.number().int().min(0).max(100).optional(),
    dailyQuantity: z.number().int().min(0),
    allocatedQuantity: z.number().int().min(0).optional(),
    unitCost: z.number().min(0).optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
    isActive: z.number().int().min(0).max(1).optional(),
});

type Params = { params: Promise<{ id: string }> };

/** POST /api/v1/hq/orders/:id/allocations — 세부 주문서 추가 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const body = await req.json();
        const input = createSchema.parse(body);

        const svc = new OrderAllocationService(db);
        const row = await svc.createAllocation(Number(id), input);
        return ok(row, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof OrderError) return error(e.code, e.message, 400);
        console.error("POST /hq/orders/:id/allocations error:", e);
        return errors.internal();
    }
}
