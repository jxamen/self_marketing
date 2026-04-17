import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { NoticeService, NoticeError } from "@/lib/services/notice/notice.service";
import { ok, errors, error } from "@/lib/utils/response";

const schema = z.object({
    sourceId: z.number().int().positive(),
});

/** POST /api/v1/distributor/notices/copy — 본사 공지를 내 클라이언트용으로 복제 */
export async function POST(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;
        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json();
        const input = schema.parse(body);
        const svc = new NoticeService(db);
        const created = await svc.copyFromHq(input.sourceId, distributorId, String(auth.userId));
        return ok(created, 201);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof NoticeError) return error(e.code, e.message, e.code === "NOT_FOUND" ? 404 : 400);
        console.error("POST /distributor/notices/copy error:", e);
        return errors.internal();
    }
}
