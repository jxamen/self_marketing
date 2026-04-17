import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** POST /api/v1/hq/mission-pages/upload-image — 미션 페이지 슬롯용 이미지 업로드 (R2) */
export async function POST(req: NextRequest) {
    try {
        const { env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const formData = await req.formData();
        const file = formData.get("file") as File | null;

        if (!file) return errors.badRequest("파일이 필요합니다");

        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) return errors.badRequest("파일 크기는 10MB 이하여야 합니다");

        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
        if (!allowedTypes.includes(file.type)) return errors.badRequest("이미지 파일만 허용됩니다 (jpg/png/webp/gif)");

        const ext = file.name.split(".").pop() ?? "png";
        const key = `mission-pages/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

        await env.FILES.put(key, await file.arrayBuffer(), {
            httpMetadata: { contentType: file.type },
        });

        const url = `/api/v1/hq/mission-pages/upload-image?key=${encodeURIComponent(key)}`;

        return ok({ key, url });
    } catch (e) {
        console.error("POST mission-pages/upload-image error:", e);
        return errors.internal();
    }
}

/** GET /api/v1/hq/mission-pages/upload-image?key=... — 업로드된 이미지 조회 */
export async function GET(req: NextRequest) {
    try {
        const { env } = await getEnv();

        const key = req.nextUrl.searchParams.get("key");
        if (!key) return errors.badRequest("key가 필요합니다");

        const obj = await env.FILES.get(key);
        if (!obj) return new Response("Not Found", { status: 404 });

        const headers = new Headers();
        headers.set("Content-Type", obj.httpMetadata?.contentType ?? "image/png");
        headers.set("Cache-Control", "public, max-age=86400");

        return new Response(obj.body, { headers });
    } catch (e) {
        console.error("GET mission-pages/upload-image error:", e);
        return errors.internal();
    }
}
