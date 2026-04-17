import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { replaceProductMediaMappingsSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/products/:id/media-mappings — 상품의 매체 매핑 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MediaService(db);
        const rows = await svc.listProductMediaMappings(Number(id));

        return ok(rows);
    } catch (e) {
        console.error("GET /hq/products/:id/media-mappings error:", e);
        return errors.internal();
    }
}

/** PUT /api/v1/hq/products/:id/media-mappings — 매핑 일괄 교체 (가중치 합계 100 검증) */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = replaceProductMediaMappingsSchema.parse(body);

        const svc = new MediaService(db);
        const result = await svc.replaceProductMediaMappings(Number(id), input.mappings);

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("PUT /hq/products/:id/media-mappings error:", e);
        return errors.internal();
    }
}
