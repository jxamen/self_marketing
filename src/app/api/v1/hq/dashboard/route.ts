import { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { ok, errors } from "@/lib/utils/response";
import { sql, eq, and, gte, count, sum } from "drizzle-orm";
import { orders } from "@/lib/db/schema/orders";
import { chargeRequests } from "@/lib/db/schema/charge";
import { users } from "@/lib/db/schema/auth";
import { products } from "@/lib/db/schema/products";

/** GET /api/v1/hq/dashboard — 대시보드 통계 */
export async function GET(req: NextRequest) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["hq_admin", "hq_ops", "finance_ops"]);
        if (authResult instanceof Response) return authResult;

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
        const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).toISOString();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

        // ─── 주문 통계 ───
        const orderStats = async (since: string) => {
            const rows = await db
                .select({
                    status: orders.status,
                    cnt: count(),
                    total: sum(orders.totalPrice),
                })
                .from(orders)
                .where(gte(orders.createdAt, since))
                .groupBy(orders.status);

            const result = { total: 0, pending: 0, running: 0, completed: 0, canceled: 0, totalAmount: 0 };
            for (const r of rows) {
                const c = Number(r.cnt);
                const t = Number(r.total ?? 0);
                result.total += c;
                result.totalAmount += t;
                if (r.status === "pending") result.pending = c;
                if (r.status === "running") result.running = c;
                if (r.status === "completed") result.completed = c;
                if (r.status === "canceled") result.canceled = c;
            }
            return result;
        };

        const [todayOrders, weekOrders, monthOrders] = await Promise.all([
            orderStats(todayStart),
            orderStats(weekStart),
            orderStats(monthStart),
        ]);

        // ─── 대기 중 요청 ───
        const [pendingCharges, pendingOrders] = await Promise.all([
            db.select({ cnt: count() }).from(chargeRequests)
                .where(and(eq(chargeRequests.status, "pending"))).get(),
            db.select({ cnt: count() }).from(orders)
                .where(eq(orders.status, "pending")).get(),
        ]);

        // ─── 신규 가입 (오늘) ───
        const newSignups = await db
            .select({ cnt: count() })
            .from(users)
            .where(gte(users.createdAt, todayStart))
            .get();

        // ─── 신규 가입 (최근 7일 일별) ───
        const signupDays = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const dayStart = d.toISOString();
            const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).toISOString();
            const result = await db
                .select({ cnt: count() })
                .from(users)
                .where(and(gte(users.createdAt, dayStart), sql`${users.createdAt} < ${dayEnd}`))
                .get();
            signupDays.push({
                date: `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`,
                count: result?.cnt ?? 0,
            });
        }

        // ─── 상품별 캠페인 현황 (진행 중 주문 수) ───
        const campaignRows = await db
            .select({
                productType: products.productType,
                activeOrders: sql<number>`SUM(CASE WHEN ${orders.status} = 'running' THEN 1 ELSE 0 END)`,
                totalOrders: count(),
            })
            .from(orders)
            .leftJoin(products, eq(products.id, orders.productId))
            .groupBy(products.productType);

        const campaigns = campaignRows.map((r) => ({
            type: r.productType ?? "기타",
            active: Number(r.activeOrders ?? 0),
            total: Number(r.totalOrders),
        }));

        return ok({
            orders: {
                today: todayOrders,
                week: weekOrders,
                month: monthOrders,
            },
            pending: {
                charges: pendingCharges?.cnt ?? 0,
                orders: pendingOrders?.cnt ?? 0,
            },
            newSignups: newSignups?.cnt ?? 0,
            signupDays,
            campaigns,
        });
    } catch (e) {
        console.error("GET /hq/dashboard error:", e);
        return errors.internal();
    }
}
