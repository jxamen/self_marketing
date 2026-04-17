import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { users } from "@/lib/db/schema/auth";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/client/profile — 클라이언트 자신의 프로필 조회 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["client"]);
        if (auth instanceof Response) return auth;

        const user = await db.select().from(users).where(eq(users.id, auth.userId)).get();
        if (!user) return errors.notFound("사용자를 찾을 수 없습니다");

        return ok({
            id: user.id,
            email: user.email,
            name: user.name,
            phone: user.phone,
            businessNumber: user.businessNumber,
            bankName: user.bankName,
            bankAccount: user.bankAccount,
            bankHolder: user.bankHolder,
            businessLicenseKey: user.businessLicenseKey,
            createdAt: user.createdAt,
        });
    } catch (e) {
        console.error("GET /client/profile error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/client/profile — 클라이언트 자신의 프로필 수정 */
export async function PATCH(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["client"]);
        if (auth instanceof Response) return auth;

        const body = await req.json() as Record<string, unknown>;

        const allowed = ["name", "phone", "businessNumber", "bankName", "bankAccount", "bankHolder", "businessLicenseKey"];
        const updates: Record<string, unknown> = {};
        for (const key of allowed) {
            if (key in body) updates[key] = body[key];
        }

        if (Object.keys(updates).length === 0) {
            return errors.badRequest("수정할 항목이 없습니다");
        }

        updates.updatedAt = new Date().toISOString();
        await db.update(users).set(updates).where(eq(users.id, auth.userId));

        const updated = await db.select().from(users).where(eq(users.id, auth.userId)).get();

        return ok({
            id: updated!.id,
            email: updated!.email,
            name: updated!.name,
            phone: updated!.phone,
            businessNumber: updated!.businessNumber,
            bankName: updated!.bankName,
            bankAccount: updated!.bankAccount,
            bankHolder: updated!.bankHolder,
            businessLicenseKey: updated!.businessLicenseKey,
        });
    } catch (e) {
        console.error("PATCH /client/profile error:", e);
        return errors.internal();
    }
}
