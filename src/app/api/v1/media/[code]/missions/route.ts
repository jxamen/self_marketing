import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { ok, error as errResp, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ code: string }> };

/**
 * GET /api/v1/media/:code/missions
 * 외부 매체가 "지금 참여 가능한 미션 리스트" 를 가져가는 엔드포인트.
 * 인증: X-API-KEY 헤더
 * 미션 단위 = 진행 중인 주문(order). 각 미션 필드:
 *   campaignId, campaignCode, title, description, price, fields(주문 입력값)
 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const apiKey = req.headers.get("x-api-key") ?? req.headers.get("X-API-KEY");
        if (!apiKey) {
            return errResp("MISSING_API_KEY", "X-API-KEY 헤더가 필요합니다", 401);
        }

        const { db } = await getEnv();
        const { code } = await params;
        const svc = new MediaService(db);

        const media = await svc.getMediaByApiKey(code, apiKey);
        if (!media) {
            return errResp("INVALID_API_KEY", "매체 코드 또는 API 키가 유효하지 않습니다", 401);
        }
        if (media.status !== "active") {
            return errResp("MEDIA_INACTIVE", "비활성 상태의 매체입니다", 403);
        }

        const rows = await svc.listMissionsForMedia(media.id);
        return ok(rows);
    } catch (e) {
        console.error("GET /media/:code/missions error:", e);
        return errors.internal();
    }
}
