import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaError } from "@/lib/services/media/media.service";
import { MediaPostbackService } from "@/lib/services/media/media-postback.service";
import { requireAuth } from "@/lib/middleware/auth";
import { replacePayloadFieldsSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/media-sources/:id/payload-fields?productId=N — (매체, 상품) 페이로드 필드 목록 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const productIdRaw = new URL(req.url).searchParams.get("productId");
        const productId = productIdRaw ? Number(productIdRaw) : NaN;
        if (!Number.isFinite(productId) || productId <= 0) {
            return errors.badRequest("productId 파라미터 필수");
        }

        const svc = new MediaPostbackService(db);
        const fields = await svc.listPayloadFields(Number(id), productId);

        return ok(fields);
    } catch (e) {
        console.error("GET /hq/media-sources/:id/payload-fields error:", e);
        return errors.internal();
    }
}

/** PUT /api/v1/hq/media-sources/:id/payload-fields — (매체, 상품) 페이로드 필드 일괄 교체 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = replacePayloadFieldsSchema.parse(body);

        const svc = new MediaPostbackService(db);
        const result = await svc.replacePayloadFields(Number(id), input.productId, input.fields);

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("PUT /hq/media-sources/:id/payload-fields error:", e);
        return errors.internal();
    }
}
