import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { AuthService, AuthError } from "@/lib/services/auth/auth.service";
import { loginSchema } from "@/lib/validators/auth.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const input = loginSchema.parse(body);

        const { db, env } = await getEnv();
        const authService = new AuthService(db, env.JWT_SECRET);

        const result = await authService.login(input);

        return ok({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            user: result.user,
        });
    } catch (e) {
        if (e instanceof ZodError) {
            return errors.badRequest(e.issues[0].message);
        }
        if (e instanceof AuthError) {
            const statusMap: Record<string, number> = {
                INVALID_CREDENTIALS: 401,
                EMAIL_NOT_VERIFIED: 403,
                ACCOUNT_DISABLED: 403,
            };
            return error(e.code, e.message, statusMap[e.code] ?? 400);
        }
        console.error("login error:", e);
        return errors.internal();
    }
}
