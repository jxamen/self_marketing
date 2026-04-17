import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { MediaService } from "@/lib/services/media/media.service";
import { requireAuth } from "@/lib/middleware/auth";
import { paginated, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/v1/hq/orders/:id/participations
 * 주문 단위 참여 로그 — 모든 매체의 participations 합산.
 *
 * query:
 *   page (default 1), perPage (default 50, max 200)
 *   format=csv → CSV 다운로드 (페이지네이션 무시, 전체 반환)
 */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();
        const auth = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops"]);
        if (auth instanceof Response) return auth;

        const { id } = await params;
        const url = new URL(req.url);
        const format = url.searchParams.get("format");
        const svc = new MediaService(db);

        if (format === "csv") {
            const result = await svc.listOrderParticipations(Number(id), { includeAll: true });
            // 서비스가 DESC 반환 → CSV 는 오래된 순으로 정렬 + 1부터 순번 부여
            const rows = [...result.data].reverse();
            const header = ["seq", "created_at", "allocation_id", "external_user_key", "external_tx_id", "status", "ip_address"];
            const escape = (v: unknown) => {
                if (v == null) return "";
                const s = String(v);
                return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
            };
            const lines = [header.join(",")];
            rows.forEach((r, idx) => {
                lines.push([
                    idx + 1, r.createdAt, r.allocationId,
                    r.externalUserKey ?? "", r.externalTransactionId ?? "",
                    r.status, r.ipAddress ?? "",
                ].map(escape).join(","));
            });
            const csv = "\uFEFF" + lines.join("\n"); // BOM for Excel
            return new Response(csv, {
                headers: {
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition": `attachment; filename="order-${id}-participations.csv"`,
                },
            });
        }

        const page = Number(url.searchParams.get("page") ?? "1");
        const perPage = Number(url.searchParams.get("perPage") ?? "50");
        const result = await svc.listOrderParticipations(Number(id), { page, perPage });
        return paginated(result.data, { total: result.total, page: result.page, perPage: result.perPage });
    } catch (e) {
        console.error("GET /hq/orders/:id/participations error:", e);
        return errors.internal();
    }
}
