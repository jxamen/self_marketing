import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { DistributorService, DistributorError } from "@/lib/services/distributor/distributor.service";
import { EmailService } from "@/lib/services/email/email.service";
import { requireAuth } from "@/lib/middleware/auth";
import { distributorListQuerySchema, createDistributorSchema } from "@/lib/validators/distributor.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/hq/distributors — 총판 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = distributorListQuerySchema.parse(params);

        const svc = new DistributorService(db);
        const result = await svc.listDistributors(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/distributors error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/distributors — 총판 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createDistributorSchema.parse(body);

        const svc = new DistributorService(db);
        const result = await svc.createDistributor(input);
        const { invitationToken, ...dist } = result;

        // 관리자 초대 이메일 발송
        let emailSent = false;
        try {
            const emailSvc = new EmailService(db, env.NCP_API_KEY, env.NCP_SECRET_KEY);
            emailSent = await emailSvc.sendInvitationEmail({
                userId: dist.adminUserId,
                email: dist.adminEmail,
                name: input.adminName,
                token: invitationToken,
                appBaseUrl: env.APP_BASE_URL,
            });
        } catch (e) {
            console.error("총판 관리자 초대 이메일 발송 실패:", e);
        }

        return ok({ ...dist, emailSent }, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof DistributorError) {
            return error(e.code, e.message, 400);
        }
        console.error("POST /hq/distributors error:", e);
        return errors.internal();
    }
}
