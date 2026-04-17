import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MemberService, MemberError } from "@/lib/services/member/member.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateStaffSchema } from "@/lib/validators/member.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/staff/:id — 직원 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MemberService(db);
        const staff = await svc.getStaffById(Number(id));

        if (!staff) return errors.notFound("직원");

        return ok(staff);
    } catch (e) {
        console.error("GET /hq/staff/:id error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/staff/:id — 직원 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateStaffSchema.parse(body);

        const svc = new MemberService(db);
        const staff = await svc.updateStaff(Number(id), input);

        return ok(staff);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MemberError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("PATCH /hq/staff/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/staff/:id — 직원 정지 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MemberService(db);
        await svc.suspendMember(Number(id));

        return ok({ message: "직원이 정지되었습니다" });
    } catch (e) {
        if (e instanceof MemberError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("DELETE /hq/staff/:id error:", e);
        return errors.internal();
    }
}
