import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** POST /api/v1/hq/distributors/:id/design-upload — 로고/파비콘 업로드 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        const type = formData.get("type") as string | null; // "logo" | "favicon"

        if (!file) return errors.badRequest("파일이 필요합니다");
        if (!type || !["logo", "favicon"].includes(type)) return errors.badRequest("type은 logo 또는 favicon이어야 합니다");

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) return errors.badRequest("파일 크기는 5MB 이하여야 합니다");

        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"];
        if (!allowedTypes.includes(file.type)) return errors.badRequest("이미지 파일만 허용됩니다");

        const ext = file.name.split(".").pop() ?? "png";
        const key = `distributor/${id}/${type}_${Date.now()}.${ext}`;

        await env.FILES.put(key, file.stream(), {
            httpMetadata: { contentType: file.type },
        });

        const url = `/api/v1/hq/distributors/${id}/design-upload?key=${encodeURIComponent(key)}`;

        return ok({ key, url });
    } catch (e) {
        console.error("POST design-upload error:", e);
        return errors.internal();
    }
}

/** GET /api/v1/hq/distributors/:id/design-upload?key=... — 업로드된 파일 조회 */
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
        console.error("GET design-upload error:", e);
        return errors.internal();
    }
}
