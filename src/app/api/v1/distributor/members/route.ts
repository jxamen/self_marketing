import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { MemberService } from "@/lib/services/member/member.service";
import { paginated, errors } from "@/lib/utils/response";
import { z, ZodError } from "zod";

const querySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(["pending_verification", "active", "suspended", "blocked"]).optional(),
    search: z.string().max(100).optional(),
});

/** GET /api/v1/distributor/members — 소속 클라이언트 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = querySchema.parse(params);

        const svc = new MemberService(db);
        const result = await svc.listMembers({
            ...query,
            role: "client",
            distributorId,
        });

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /distributor/members error:", e);
        return errors.internal();
    }
}
