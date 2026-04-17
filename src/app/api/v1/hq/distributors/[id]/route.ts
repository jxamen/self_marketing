import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { DistributorService, DistributorError } from "@/lib/services/distributor/distributor.service";
import { requireAuth } from "@/lib/middleware/auth";
import { updateDistributorSchema } from "@/lib/validators/distributor.validator";
import { ok, errors, error } from "@/lib/utils/response";
import { ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/hq/distributors/:id — 총판 상세 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new DistributorService(db);
        const dist = await svc.getDistributorById(Number(id));

        if (!dist) return errors.notFound("총판");

        return ok(dist);
    } catch (e) {
        console.error("GET /hq/distributors/:id error:", e);
        return errors.internal();
    }
}

/** PATCH /api/v1/hq/distributors/:id — 총판 수정 */
export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const body = await req.json();
        const input = updateDistributorSchema.parse(body);

        const svc = new DistributorService(db);
        const dist = await svc.updateDistributor(Number(id), input);

        return ok(dist);
    } catch (e) {
        if (e instanceof ZodError) return errors.badRequest(e.issues[0].message);
        if (e instanceof DistributorError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("PATCH /hq/distributors/:id error:", e);
        return errors.internal();
    }
}

/** DELETE /api/v1/hq/distributors/:id — 총판 정지 */
export async function DELETE(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const svc = new DistributorService(db);
        await svc.suspendDistributor(Number(id));

        return ok({ message: "총판이 정지되었습니다" });
    } catch (e) {
        if (e instanceof DistributorError) {
            const status = e.code === "NOT_FOUND" ? 404 : 400;
            return error(e.code, e.message, status);
        }
        console.error("DELETE /hq/distributors/:id error:", e);
        return errors.internal();
    }
}
