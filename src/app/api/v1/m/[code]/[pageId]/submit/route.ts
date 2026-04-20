import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getEnv } from "@/lib/env";
import { MissionLandingService, MissionLandingError } from "@/lib/services/mission-pages/mission-landing.service";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ code: string; pageId: string }> };

const submitSchema = z.object({
    allocationId: z.number().int().min(0),
    externalUserKey: z.string().max(200).nullable().optional(),
    externalTransactionId: z.string().max(200).nullable().optional(),
    answer: z.string().max(2000).optional(),
    imageUploaded: z.boolean().optional(),
    testMode: z.boolean().optional(),
});

/**
 * POST /api/v1/m/:code/:pageId/submit
 * 참여자 제출 → verification_config 기반 자동 검증 → participation 기록.
 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db } = await getEnv();
        const { code, pageId } = await params;

        const pageIdNum = Number(pageId);
        if (!Number.isFinite(pageIdNum) || pageIdNum <= 0) {
            return errors.badRequest("pageId 형식 오류");
        }

        const body = await req.json();
        const input = submitSchema.parse(body);

        const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? null;

        const svc = new MissionLandingService(db);
        const result = await svc.submit({
            mediaCode: code,
            pageId: pageIdNum,
            allocationId: input.allocationId,
            externalUserKey: input.externalUserKey ?? null,
            externalTransactionId: input.externalTransactionId ?? null,
            ipAddress: ip,
            input: { answer: input.answer, imageUploaded: input.imageUploaded },
            testMode: input.testMode,
        });

        return ok(result);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof MissionLandingError) return error(e.code, e.message, 400);
        console.error("POST /m/:code/:pageId/submit error:", e);
        return errors.internal();
    }
}
