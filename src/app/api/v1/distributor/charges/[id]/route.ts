import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService, ChargeError } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/distributor/charges/:id — 충전 요청 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const { id } = await params;

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const svc = new ChargeService(db);
        const result = await svc.getChargeRequest(id, { distributorId });

        if (!result) return errors.notFound("충전 요청");

        return ok(result);
    } catch (e) {
        console.error("GET /distributor/charges/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/distributor/charges/:id — 충전 요청 삭제 (미승인 건만) */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new ChargeService(db);
        await svc.deleteChargeRequest(id, String(authResult.userId));
        return ok({ message: "충전 요청이 삭제되었습니다" });
    } catch (e) {
        if (e instanceof ChargeError) {
            return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        }
        console.error("DELETE /distributor/charges/:id error:", e);
        return errors.internal();
    }
}
