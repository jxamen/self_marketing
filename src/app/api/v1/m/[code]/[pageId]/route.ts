import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MissionLandingService, MissionLandingError } from "@/lib/services/mission-pages/mission-landing.service";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ code: string; pageId: string }> };

/**
 * GET /api/v1/m/:code/:pageId?a=allocationId
 * 참여자 랜딩 컨텍스트 조회 (미디어·미션 페이지·할당 해석).
 * 인증 불필요 — 외부에서 직접 호출되는 공개 API.
 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db } = await getEnv();
        const { code, pageId } = await params;

        const pageIdNum = Number(pageId);
        if (!Number.isFinite(pageIdNum) || pageIdNum <= 0) {
            return errors.badRequest("pageId 형식 오류");
        }

        const url = new URL(req.url);
        const allocRaw = url.searchParams.get("a");
        const allocationId = allocRaw ? Number(allocRaw) : null;
        if (allocRaw && (!Number.isFinite(allocationId) || (allocationId as number) <= 0)) {
            return errors.badRequest("a 파라미터 형식 오류");
        }
        const testMode = url.searchParams.get("test") === "1";

        const svc = new MissionLandingService(db);
        const ctx = await svc.resolveContext(code, pageIdNum, allocationId, testMode);
        return ok(ctx);
    } catch (e) {
        if (e instanceof MissionLandingError) return error(e.code, e.message, 400);
        console.error("GET /m/:code/:pageId error:", e);
        return errors.internal();
    }
}
