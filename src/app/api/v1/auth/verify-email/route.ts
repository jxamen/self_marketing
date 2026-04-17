import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { AuthService, AuthError } from "@/lib/services/auth/auth.service";
import { verifyEmailSchema } from "@/lib/validators/auth.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { token } = verifyEmailSchema.parse(body);

        const { db, env } = await getEnv();
        const authService = new AuthService(db, env.JWT_SECRET);

        const result = await authService.verifyEmail(token);

        return ok({ userId: result.userId, message: "이메일 인증이 완료되었습니다." });
    } catch (e) {
        if (e instanceof ZodError) {
            return errors.badRequest(e.issues[0].message);
        }
        if (e instanceof AuthError) {
            return error(e.code, e.message, 400);
        }
        console.error("verify-email error:", e);
        return errors.internal();
    }
}
