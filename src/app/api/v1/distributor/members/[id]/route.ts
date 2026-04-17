import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MemberService } from "@/lib/services/member/member.service";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/distributor/members/:id — 소속 회원 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const svc = new MemberService(db);
        const member = await svc.getMemberById(Number(id));

        if (!member) return errors.notFound("회원");
        if (member.distributorId !== distributorId) return errors.forbidden();

        return ok(member);
    } catch (e) {
        console.error("GET /distributor/members/:id error:", e);
        return errors.internal();
    }
}
