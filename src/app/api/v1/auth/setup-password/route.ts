import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { AuthService, AuthError } from "@/lib/services/auth/auth.service";
import { resetPasswordSchema } from "@/lib/validators/auth.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** POST /api/v1/auth/setup-password — 초대 토큰으로 비밀번호 설정 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const body = await req.json();
        const input = resetPasswordSchema.parse(body);

        const svc = new AuthService(db, env.JWT_SECRET);
        const result = await svc.setupPasswordFromInvite(input.token, input.password);

        return ok({ userId: result.userId, message: "비밀번호가 설정되었습니다" });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof AuthError) {
            const status = e.code === "TOKEN_EXPIRED" || e.code === "TOKEN_USED" ? 400 : 404;
            return error(e.code, e.message, status);
        }
        console.error("POST /auth/setup-password error:", e);
        return errors.internal();
    }
}
