import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MissionLandingService, MissionLandingError } from "@/lib/services/mission-pages/mission-landing.service";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ code: string; pageId: string }> };

/**
 * POST /api/v1/m/:code/:pageId/submit
 * multipart/form-data:
 *   - allocationId (required)
 *   - externalUserKey (optional)
 *   - externalTransactionId (optional)
 *   - answer (text, optional)
 *   - image (file, optional)
 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db } = await getEnv();
        const { code, pageId } = await params;

        const pageIdNum = Number(pageId);
        if (!Number.isFinite(pageIdNum) || pageIdNum <= 0) {
            return errors.badRequest("pageId 형식 오류");
        }

        // multipart (파일 포함) 또는 JSON 양쪽 지원
        const contentType = req.headers.get("content-type") ?? "";
        let allocationId: number;
        let externalUserKey: string | null = null;
        let externalTransactionId: string | null = null;
        let answer: string | undefined;
        let image: File | Blob | undefined;

        if (contentType.startsWith("multipart/form-data")) {
            const form = await req.formData();
            const allocRaw = form.get("allocationId");
            allocationId = Number(typeof allocRaw === "string" ? allocRaw : "");
            const u = form.get("externalUserKey");
            externalUserKey = typeof u === "string" && u ? u : null;
            const t = form.get("externalTransactionId");
            externalTransactionId = typeof t === "string" && t ? t : null;
            const a = form.get("answer");
            answer = typeof a === "string" ? a : undefined;
            const img = form.get("image");
            if (img && typeof img !== "string") image = img as File;
        } else {
            const body = await req.json() as {
                allocationId?: number | string;
                externalUserKey?: string | null;
                externalTransactionId?: string | null;
                answer?: string;
            };
            allocationId = Number(body.allocationId);
            externalUserKey = body.externalUserKey ?? null;
            externalTransactionId = body.externalTransactionId ?? null;
            answer = body.answer;
        }

        if (!Number.isFinite(allocationId) || allocationId <= 0) {
            return errors.badRequest("allocationId 형식 오류");
        }

        const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? null;

        const svc = new MissionLandingService(db);
        const result = await svc.submit({
            mediaCode: code,
            pageId: pageIdNum,
            allocationId,
            externalUserKey,
            externalTransactionId,
            ipAddress: ip,
            input: { answer, file: image },
        });

        return ok(result);
    } catch (e) {
        if (e instanceof MissionLandingError) return error(e.code, e.message, 400);
        console.error("POST /m/:code/:pageId/submit error:", e);
        return errors.internal();
    }
}
