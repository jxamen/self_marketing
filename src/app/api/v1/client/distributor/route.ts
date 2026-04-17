import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { distributors } from "@/lib/db/schema/distributors";
import { ok, errors } from "@/lib/utils/response";

/** GET /api/v1/client/distributor — 클라이언트가 속한 총판의 공개 정보 (입금 계좌 등) */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["client", "ds_admin"]);
        if (auth instanceof Response) return auth;

        const distributorId = auth.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const row = await db
            .select({
                id: distributors.id,
                name: distributors.name,
                bankName: distributors.bankName,
                bankAccount: distributors.bankAccount,
                bankHolder: distributors.bankHolder,
            })
            .from(distributors)
            .where(eq(distributors.id, distributorId))
            .get();

        if (!row) return errors.notFound("총판을 찾을 수 없습니다");
        return ok(row);
    } catch (e) {
        console.error("GET /client/distributor error:", e);
        return errors.internal();
    }
}
