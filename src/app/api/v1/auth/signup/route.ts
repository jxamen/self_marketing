import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { AuthService, AuthError } from "@/lib/services/auth/auth.service";
import { signupSchema } from "@/lib/validators/auth.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const input = signupSchema.parse(body);

        const { db, env } = await getEnv();
        const authService = new AuthService(db, env.JWT_SECRET);

        const result = await authService.signup(input);

        // TODO: NCP Cloud Outbound Mailer로 인증 이메일 발송 (Phase 1 후반)
        // 지금은 토큰을 응답에 포함 (개발용)

        return ok(
            {
                userId: result.userId,
                message: "회원가입이 완료되었습니다. 이메일을 확인해주세요.",
                // 개발용 — 프로덕션에서는 제거
                _devVerificationToken: result.verificationToken,
            },
            201,
        );
    } catch (e) {
        if (e instanceof ZodError) {
            return errors.badRequest(e.issues[0].message);
        }
        if (e instanceof AuthError) {
            const status = e.code === "EMAIL_EXISTS" ? 409 : 400;
            return error(e.code, e.message, status);
        }
        console.error("signup error:", e);
        return errors.internal();
    }
}
