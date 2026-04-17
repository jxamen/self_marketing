import { NextRequest } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { MediaService, MediaError } from "@/lib/services/media/media.service";
import { ok, error as errResp, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ code: string }> };

const schema = z.object({
    allocationId: z.number().int().positive(),
    externalUserKey: z.string().optional(),
    externalTransactionId: z.string().optional(),
    rawPayload: z.unknown().optional(),
});

/**
 * POST /api/v1/media/:code/participations
 * 외부 매체가 참여 1건을 서버에 통지.
 * 인증: X-API-KEY. 중복 externalTransactionId 는 409 DUPLICATE_TX.
 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const apiKey = req.headers.get("x-api-key") ?? req.headers.get("X-API-KEY");
        if (!apiKey) return errResp("MISSING_API_KEY", "X-API-KEY 헤더가 필요합니다", 401);

        const { db } = await getEnv();
        const { code } = await params;
        const svc = new MediaService(db);

        const media = await svc.getMediaByApiKey(code, apiKey);
        if (!media) return errResp("INVALID_API_KEY", "매체 코드 또는 API 키가 유효하지 않습니다", 401);
        if (media.status !== "active") return errResp("MEDIA_INACTIVE", "비활성 매체입니다", 403);

        const body = await req.json();
        const input = schema.parse(body);

        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

        const participation = await svc.recordParticipation({
            allocationId: input.allocationId,
            externalUserKey: input.externalUserKey,
            externalTransactionId: input.externalTransactionId,
            ipAddress: ip,
            rawPayload: input.rawPayload ?? body,
        });

        return ok(participation, 201);
    } catch (e) {
        if (e instanceof MediaError) {
            const status = e.code === "ALLOCATION_NOT_FOUND" ? 404
                : e.code === "DUPLICATE_TX" ? 409
                : e.code === "ALLOCATION_EXHAUSTED" ? 409
                : 400;
            return errResp(e.code, e.message, status);
        }
        if (e instanceof z.ZodError) return errResp("VALIDATION", "입력 검증 실패", 400);
        console.error("POST /media/:code/participations error:", e);
        return errors.internal();
    }
}
