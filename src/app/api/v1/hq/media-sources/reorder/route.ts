import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { reorderMediaSchema } from "@/lib/validators/media.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const body = await req.json();
        const input = reorderMediaSchema.parse(body);
        const svc = new MediaService(db);
        const result = await svc.reorderMedia(input.orderedIds);

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MediaError) return error(e.code, e.message, 400);
        console.error("POST /hq/media-sources/reorder error:", e);
        return errors.internal();
    }
}
