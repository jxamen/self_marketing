import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { paginated, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/v1/hq/allocations/:id/participations
 * 특정 세부 주문서(allocation)의 참여 로그 (append-only media_participations)
 * query: page (default 1), perPage (default 50, max 200)
 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (authResult instanceof Response) return authResult;

        const { id } = await params;
        const url = new URL(req.url);
        const format = url.searchParams.get("format");
        const svc = new MediaService(db);

        if (format === "csv") {
            const result = await svc.listAllocationParticipations(Number(id), { page: 1, perPage: 10000 });
            const rows = [...result.data].reverse(); // DESC → ASC (오래된 순)
            const header = ["seq", "created_at", "allocation_id", "external_user_key", "external_tx_id", "status", "ip_address"];
            const escape = (v: unknown) => {
                if (v == null) return "";
                const s = String(v);
                return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
            };
            const lines = [header.join(",")];
            rows.forEach((r, idx) => {
                lines.push([
                    idx + 1, r.createdAt, r.allocationId, r.externalUserKey ?? "",
                    r.externalTransactionId ?? "", r.status, r.ipAddress ?? "",
                ].map(escape).join(","));
            });
            const csv = "\uFEFF" + lines.join("\n");
            return new Response(csv, {
                headers: {
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition": `attachment; filename="allocation-${id}-participations.csv"`,
                },
            });
        }

        const page = Number(url.searchParams.get("page") ?? "1");
        const perPage = Number(url.searchParams.get("perPage") ?? "50");

        const result = await svc.listAllocationParticipations(Number(id), { page, perPage });
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        console.error("GET /hq/allocations/:id/participations error:", e);
        return errors.internal();
    }
}
