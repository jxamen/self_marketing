import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { users } from "@/lib/db/schema/auth";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors, error } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/members/:id/business-license — 사업자 등록증 이미지 조회 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const user = await db.select({ businessLicenseKey: users.businessLicenseKey }).from(users).where(eq(users.id, Number(id))).get();

        if (!user) return errors.notFound("회원");
        if (!user.businessLicenseKey) return error("NO_LICENSE", "사업자 등록증이 없습니다", 404);

        const obj = await env.FILES.get(user.businessLicenseKey);
        if (!obj) return error("FILE_NOT_FOUND", "파일을 찾을 수 없습니다", 404);

        const headers = new Headers();
        headers.set("Content-Type", obj.httpMetadata?.contentType ?? "image/png");
        headers.set("Cache-Control", "private, max-age=3600");

        return new Response(obj.body, { headers });
    } catch (e) {
        console.error("GET /hq/members/:id/business-license error:", e);
        return errors.internal();
    }
}

/** POST /api/v1/hq/members/:id/business-license — 사업자 등록증 업로드 */
export async function POST(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const user = await db.select({ id: users.id, businessLicenseKey: users.businessLicenseKey }).from(users).where(eq(users.id, Number(id))).get();

        if (!user) return errors.notFound("회원");

        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        if (!file) return errors.badRequest("파일이 필요합니다");

        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) return errors.badRequest("파일 크기는 10MB 이하여야 합니다");

        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
        if (!allowedTypes.includes(file.type)) return errors.badRequest("jpg, png, webp, pdf 파일만 허용됩니다");

        // 기존 파일 삭제
        if (user.businessLicenseKey) {
            await env.FILES.delete(user.businessLicenseKey);
        }

        const ext = file.name.split(".").pop() ?? "png";
        const key = `business-license/${id}_${Date.now()}.${ext}`;

        await env.FILES.put(key, file.stream(), {
            httpMetadata: { contentType: file.type },
        });

        await db.update(users).set({
            businessLicenseKey: key,
            updatedAt: new Date().toISOString(),
        }).where(eq(users.id, Number(id)));

        return ok({ key });
    } catch (e) {
        console.error("POST /hq/members/:id/business-license error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/members/:id/business-license — 사업자 등록증 삭제 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const user = await db.select({ businessLicenseKey: users.businessLicenseKey }).from(users).where(eq(users.id, Number(id))).get();

        if (!user) return errors.notFound("회원");
        if (user.businessLicenseKey) {
            await env.FILES.delete(user.businessLicenseKey);
        }

        await db.update(users).set({
            businessLicenseKey: null,
            updatedAt: new Date().toISOString(),
        }).where(eq(users.id, Number(id)));

        return ok({ message: "삭제되었습니다" });
    } catch (e) {
        console.error("DELETE /hq/members/:id/business-license error:", e);
        return errors.internal();
    }
}
