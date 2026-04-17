import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ChargeService, ChargeError } from "@/lib/services/charge/charge.service";
import { requireAuth } from "@/lib/middleware/auth";
import { createChargeRequestSchema, chargeListQuerySchema } from "@/lib/validators/charge.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

/** GET /api/v1/client/charges — 내 충전 요청 목록 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = chargeListQuerySchema.parse({
            ...params,
            clientId: String(authResult.userId),
            clientType: authResult.role === "ds_admin" ? "distributor" : "client",
        });

        const svc = new ChargeService(db);
        const result = await svc.listChargeRequests(query);

        return paginated(result.data, {
            total: result.total,
            page: result.page,
            perPage: result.perPage,
        });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /client/charges error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/client/charges — 충전 요청 생성 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createChargeRequestSchema.parse(body);

        const clientId = String(authResult.userId);
        const clientType = authResult.role === "ds_admin" ? "distributor" : "client";

        const svc = new ChargeService(db);
        const result = await svc.createChargeRequest(input, clientId, clientType, clientId);

        return ok(result, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof ChargeError) return error(e.code, e.message, 400);
        console.error("POST /client/charges error:", e);
        return errors.internal();
    }
}
