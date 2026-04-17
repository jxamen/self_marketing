import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaError } from "@/lib/services/media/media.service";
import { MediaPostbackService } from "@/lib/services/media/media-postback.service";
import { requireAuth } from "@/lib/middleware/auth";
import { replaceMissionFieldsSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/v1/hq/media-sources/:id/mission-fields?productId=N
 * productId 생략 또는 "null" 이면 전역 기본 필드 조회.
 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const productIdRaw = new URL(req.url).searchParams.get("productId");
        const productId = !productIdRaw || productIdRaw === "null" ? null : Number(productIdRaw);
        if (productId !== null && (!Number.isFinite(productId) || productId <= 0)) {
            return errors.badRequest("productId 는 양수 또는 생략");
        }

        const svc = new MediaPostbackService(db);
        const fields = await svc.listMissionFields(Number(id), productId);
        return ok(fields);
    } catch (e) {
        console.error("GET /hq/media-sources/:id/mission-fields error:", e);
        return errors.internal();
    }
}

/**
 * PUT /api/v1/hq/media-sources/:id/mission-fields
 * body: { productId: number|null, fields: [...] }
 */
export async function PUT(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const body = await req.json();
        const input = replaceMissionFieldsSchema.parse(body);

        const svc = new MediaPostbackService(db);
        const result = await svc.replaceMissionFields(Number(id), input.productId, input.fields.map((f) => ({
            fieldKey: f.fieldKey,
            label: f.label ?? "",
            fieldType: f.fieldType,
            isRequired: f.isRequired,
            valueSource: f.valueSource,
            staticValue: f.staticValue ?? null,
            computedKey: f.computedKey ?? null,
            productFieldKey: f.productFieldKey ?? null,
            transform: f.transform ?? null,
            sortOrder: f.sortOrder,
        })));
        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("PUT /hq/media-sources/:id/mission-fields error:", e);
        return errors.internal();
    }
}
