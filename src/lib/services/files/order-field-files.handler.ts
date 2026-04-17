import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * 주문 동적 필드용 이미지 업로드
 *   key 규약: order-field/{userId}/{timestamp}_{rand}.{ext}
 *
 * 허용 역할: client / ds_admin / hq_admin / hq_ops
 *   - 업로드: client 중심, 관리자도 허용 (시연/샘플 등)
 *   - 다운로드: 모두 허용 (관리자가 검수 시 접근)
 */

export async function handleOrderFieldUpload(req: NextRequest) {
    try {
        const { env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["client", "ds_admin", "hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        if (!file) return errors.badRequest("파일이 필요합니다");
        if (file.size > MAX_SIZE) return errors.badRequest("파일 크기는 10MB 이하여야 합니다");
        if (!ALLOWED_TYPES.includes(file.type)) return errors.badRequest("JPEG/PNG/WEBP/GIF 이미지만 허용됩니다");

        const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const key = `order-field/${auth.userId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

        // file.stream() 은 OpenNext dev 에서 R2.put 과 호환 이슈가 있어 ArrayBuffer 로 변환
        const buffer = await file.arrayBuffer();
        await env.FILES.put(key, buffer, {
            httpMetadata: { contentType: file.type },
        });
        return ok({ key });
    } catch (e) {
        console.error("order field upload error:", e);
        const msg = e instanceof Error ? e.message : String(e);
        return error("UPLOAD_FAILED", `업로드 실패: ${msg}`, 500);
    }
}

export async function handleOrderFieldDownload(req: NextRequest) {
    try {
        const { env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET);
        if (auth instanceof Response) return auth;

        const key = req.nextUrl.searchParams.get("key");
        if (!key) return errors.badRequest("key가 필요합니다");
        if (!key.startsWith("order-field/")) return errors.badRequest("잘못된 경로");

        const obj = await env.FILES.get(key);
        if (!obj) return errors.notFound("파일");

        return new Response(obj.body, {
            headers: {
                "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
                "Cache-Control": "public, max-age=300",
            },
        });
    } catch (e) {
        console.error("order field download error:", e);
        return errors.internal();
    }
}
