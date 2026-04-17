import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { UrlAliasService } from "@/lib/services/url-alias/url-alias.service";
import { ok, errors } from "@/lib/utils/response";
import { invalidateAliasMapCache } from "@/lib/services/url-alias/url-alias.cache";

type Params = { params: Promise<{ id: string; aliasId: string }> };

/** DELETE /api/v1/hq/distributors/:id/url-aliases/:aliasId — 별칭 삭제 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id, aliasId } = await params;
        const distributorId = Number(id);

        const svc = new UrlAliasService(db);
        const existing = await svc.getAliasById(Number(aliasId));
        if (!existing) return errors.notFound("별칭");
        if (existing.distributorId !== distributorId) return errors.forbidden();

        await svc.deleteAlias(Number(aliasId));
        await invalidateAliasMapCache(env, distributorId);

        return ok({ message: "삭제되었습니다" });
    } catch (e) {
        console.error("DELETE /hq/distributors/:id/url-aliases/:aliasId error:", e);
        return errors.internal();
    }
}
