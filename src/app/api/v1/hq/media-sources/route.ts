import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { mediaListQuerySchema, createMediaSchema } from "@/lib/validators/media.validator";
import { ok, paginated, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const params = Object.fromEntries(req.nextUrl.searchParams);
        const query = mediaListQuerySchema.parse(params);
        const svc = new MediaService(db);
        const result = await svc.listMedia(query);

        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        console.error("GET /hq/media-sources error:", e);
        return errors.internal();
    }
}

export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = createMediaSchema.parse(body);
        const svc = new MediaService(db);
        const media = await svc.createMedia(input, authResult.userId);

        return ok(media, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("POST /hq/media-sources error:", e);
        return errors.internal();
    }
}
