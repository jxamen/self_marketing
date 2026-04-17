import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { setMediaProductSettingsSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/media-sources/:id/product-settings — 매체 상품 설정 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new MediaService(db);
        const settings = await svc.listMediaProductSettings(Number(id));

        return ok(settings);
    } catch (e) {
        console.error("GET /hq/media-sources/:id/product-settings error:", e);
        return errors.internal();
    }
}

/** PUT /api/v1/hq/media-sources/:id/product-settings — 매체 상품 설정 일괄 저장 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = setMediaProductSettingsSchema.parse(body);

        const svc = new MediaService(db);
        const results = await svc.replaceMediaProductSettings(Number(id), input.settings);

        return ok(results);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("PUT /hq/media-sources/:id/product-settings error:", e);
        return errors.internal();
    }
}
