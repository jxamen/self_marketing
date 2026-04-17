import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { AuthService, AuthError } from "@/lib/services/auth/auth.service";
import { refreshTokenSchema } from "@/lib/validators/auth.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { refreshToken } = refreshTokenSchema.parse(body);

        const { db, env } = await getEnv();
        const authService = new AuthService(db, env.JWT_SECRET);

        const result = await authService.refresh(refreshToken);

        return ok({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
        });
    } catch (e) {
        if (e instanceof ZodError) {
            return errors.badRequest(e.issues[0].message);
        }
        if (e instanceof AuthError) {
            return error(e.code, e.message, 401);
        }
        console.error("refresh error:", e);
        return errors.internal();
    }
}
