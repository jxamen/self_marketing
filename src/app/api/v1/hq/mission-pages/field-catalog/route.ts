import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { PLACE_COLLECTION_FIELDS } from "@/lib/services/mission-pages/field-catalog";
import { ok, errors } from "@/lib/utils/response";

/**
 * GET /api/v1/hq/mission-pages/field-catalog
 * 미션 검증 규칙에서 참조 가능한 주문 수집 필드 목록.
 * VerificationTab 의 필드 드롭다운에서 소비.
 */
export async function GET(req: NextRequest) {
    try {
        const { env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        return ok({ fields: PLACE_COLLECTION_FIELDS });
    } catch (e) {
        console.error("GET /hq/mission-pages/field-catalog error:", e);
        return errors.internal();
    }
}
