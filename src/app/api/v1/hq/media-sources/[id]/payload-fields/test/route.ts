import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaError } from "@/lib/services/media/media.service";
import { MediaPostbackService } from "@/lib/services/media/media-postback.service";
import { requireAuth } from "@/lib/middleware/auth";
import { testPayloadDispatchSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** POST /api/v1/hq/media-sources/:id/payload-fields/test — 포스트백 테스트 발송 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = testPayloadDispatchSchema.parse(body);

        const svc = new MediaPostbackService(db);
        const result = await svc.testPayloadDispatch({
            mediaId: Number(id),
            productId: input.productId,
            method: input.method,
            overrideUrl: input.overrideUrl ?? null,
            context: input.context,
            fieldsOverride: input.fieldsOverride,
            dryRun: input.dryRun,
        });

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("POST /hq/media-sources/:id/payload-fields/test error:", e);
        return errors.internal();
    }
}
