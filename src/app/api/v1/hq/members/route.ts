import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MemberService, MemberError } from "@/lib/services/member/member.service";
import { EmailService } from "@/lib/services/email/email.service";
import { requireAuth } from "@/lib/middleware/auth";
import { memberListQuerySchema, createMemberSchema } from "@/lib/validators/member.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/members — 회원 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = memberListQuerySchema.parse(params);

        const svc = new MemberService(db);
        const result = await svc.listMembers(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/members error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/members — 회원 생성 (초대) */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createMemberSchema.parse(body);

        const svc = new MemberService(db);
        const result = await svc.createMember(input);
        const { invitationToken, ...member } = result;

        // 초대 이메일 발송
        let emailSent = false;
        try {
            const emailSvc = new EmailService(db, env.NCP_API_KEY, env.NCP_SECRET_KEY);
            emailSent = await emailSvc.sendInvitationEmail({
                userId: member.id,
                email: member.email,
                name: member.name,
                token: invitationToken,
                appBaseUrl: env.APP_BASE_URL,
            });
        } catch (e) {
            console.error("초대 이메일 발송 실패:", e);
        }

        return ok({ ...member, emailSent }, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MemberError) {
            return error(e.code, e.message, 400);
        }
        console.error("POST /hq/members error:", e);
        return errors.internal();
    }
}
