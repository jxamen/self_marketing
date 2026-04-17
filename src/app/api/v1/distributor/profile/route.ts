import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { distributors } from "@/lib/db/schema/distributors";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/distributor/profile — 총판 자신의 프로필 조회 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const dist = await db.select().from(distributors).where(eq(distributors.id, distributorId)).get();
        if (!dist) return errors.notFound("총판을 찾을 수 없습니다");

        return ok({
            id: dist.id,
            name: dist.name,
            domain: dist.domain,
            contactName: dist.contactName,
            contactEmail: dist.contactEmail,
            contactPhone: dist.contactPhone,
            businessNumber: dist.businessNumber,
            bankName: dist.bankName,
            bankAccount: dist.bankAccount,
            bankHolder: dist.bankHolder,
            businessLicenseKey: dist.businessLicenseKey,
            themeJson: dist.themeJson,
            createdAt: dist.createdAt,
        });
    } catch (e) {
        console.error("GET /distributor/profile error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/distributor/profile — 총판 자신의 프로필 수정 */
export async function PATCH(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["ds_admin"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const body = await req.json() as Record<string, unknown>;

        const allowed = [
            "contactName", "contactEmail", "contactPhone", "businessNumber",
            "bankName", "bankAccount", "bankHolder", "businessLicenseKey",
        ];
        const updates: Record<string, unknown> = {};
        for (const key of allowed) {
            if (key in body) updates[key] = body[key];
        }

        if (Object.keys(updates).length === 0) {
            return errors.badRequest("수정할 항목이 없습니다");
        }

        updates.updatedAt = new Date().toISOString();

        await db.update(distributors).set(updates).where(eq(distributors.id, distributorId));

        const updated = await db.select().from(distributors).where(eq(distributors.id, distributorId)).get();

        return ok({
            id: updated!.id,
            name: updated!.name,
            domain: updated!.domain,
            contactName: updated!.contactName,
            contactEmail: updated!.contactEmail,
            contactPhone: updated!.contactPhone,
            businessNumber: updated!.businessNumber,
            bankName: updated!.bankName,
            bankAccount: updated!.bankAccount,
            bankHolder: updated!.bankHolder,
            businessLicenseKey: updated!.businessLicenseKey,
            themeJson: updated!.themeJson,
        });
    } catch (e) {
        console.error("PATCH /distributor/profile error:", e);
        return errors.internal();
    }
}
