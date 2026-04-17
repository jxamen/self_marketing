import { NextRequest } from "next/server";
import { verifyJwt } from "@/lib/utils/jwt";
import { errors } from "@/lib/utils/response";

/** 인증된 요청의 컨텍스트 */
export type AuthContext = {
    userId: number;
    role: string;
    scope: {
        distributorId?: number;
        mediaId?: number;
    };
};

type UserRole =
    | "hq_admin"
    | "hq_ops"
    | "finance_ops"
    | "rv_ops"
    | "ds_admin"
    | "client"
    | "end_user"
    | "media_user"
    | "reviewer";

/**
 * JWT 인증 미들웨어 — Bearer 토큰을 검증하고 AuthContext를 반환한다.
 * 실패 시 에러 Response를 반환.
 */
export async function authenticate(
    req: NextRequest,
    jwtSecret: string,
): Promise<AuthContext | Response> {
    const header = req.headers.get("Authorization");
    if (!header?.startsWith("Bearer ")) {
        return errors.unauthorized();
    }

    const token = header.slice(7);
    const payload = await verifyJwt(token, jwtSecret);

    if (!payload) {
        return errors.unauthorized();
    }

    return {
        userId: payload.sub,
        role: payload.role,
        scope: payload.scope ?? {},
    };
}

/**
 * RBAC 미들웨어 — 허용된 역할인지 확인한다.
 * 실패 시 에러 Response를 반환.
 */
export function authorize(
    ctx: AuthContext,
    allowedRoles: UserRole[],
): Response | null {
    if (!allowedRoles.includes(ctx.role as UserRole)) {
        return errors.forbidden();
    }
    return null;
}

/**
 * 인증 + RBAC를 한번에 처리하는 헬퍼.
 *
 * 사용법:
 *   const result = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
 *   if (result instanceof Response) return result;
 *   const ctx = result; // AuthContext
 */
export async function requireAuth(
    req: NextRequest,
    jwtSecret: string,
    allowedRoles?: UserRole[],
): Promise<AuthContext | Response> {
    const authResult = await authenticate(req, jwtSecret);
    if (authResult instanceof Response) return authResult;

    if (allowedRoles) {
        const authzError = authorize(authResult, allowedRoles);
        if (authzError) return authzError;
    }

    return authResult;
}
