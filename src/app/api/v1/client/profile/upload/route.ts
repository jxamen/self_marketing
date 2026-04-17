import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";

/** POST /api/v1/client/profile/upload — 사업자등록증 업로드 */
export async function POST(req: NextRequest) {
    try {
        const { env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["client"]);
        if (auth instanceof Response) return auth;

        const formData = await req.formData();
        const file = formData.get("file") as File | null;

        if (!file) return errors.badRequest("파일이 필요합니다");

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) return errors.badRequest("파일 크기는 5MB 이하여야 합니다");

        const allowedTypes = [
            "image/jpeg", "image/png", "image/webp",
            "image/svg+xml", "application/pdf",
        ];
        if (!allowedTypes.includes(file.type)) {
            return errors.badRequest("이미지 또는 PDF 파일만 허용됩니다");
        }

        const ext = file.name.split(".").pop() ?? "png";
        const key = `client/${auth.userId}/business_license_${Date.now()}.${ext}`;

        await env.FILES.put(key, file.stream(), {
            httpMetadata: { contentType: file.type },
        });

        const url = `/api/v1/client/profile/upload?key=${encodeURIComponent(key)}`;
        return ok({ key, url });
    } catch (e) {
        console.error("POST /client/profile/upload error:", e);
        return errors.internal();
    }
}

/** GET /api/v1/client/profile/upload?key=... — 업로드된 파일 조회 */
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
        console.error("GET /client/profile/upload error:", e);
        return new Response("Internal Server Error", { status: 500 });
    }
}
