import { and, eq, gte, lte, sql } from "drizzle-orm";
import { mediaParticipations, orders } from "@/lib/db/schema/orders";
import { products } from "@/lib/db/schema/products";
import { mediaSources } from "@/lib/db/schema/media";
import type { Database } from "@/lib/db";

export type MediaPortalMe = {
    id: number;
    name: string;
    code: string;
    apiKey: string | null;
    hmacSecret: string | null;
    webhookUrl: string | null;
    operationMode: "self" | "partner";
    status: "inactive" | "active" | "suspended";
    createdAt: string;
};

export type StatsSummaryRow = {
    productType: string;
    count: number;
    cost: number;
};

export type StatsDailyRow = {
    date: string;
    productType: string;
    count: number;
    cost: number;
};

export class MediaPortalService {
    constructor(private db: Database) {}

    /** 로그인 유저의 매체 조회 — JWT scope.mediaId 우선, fallback 으로 managerUserId 역조회 */
    async getMyMedia(userId: number, mediaIdFromToken?: number): Promise<MediaPortalMe | null> {
        let row = mediaIdFromToken
            ? await this.db.select().from(mediaSources).where(eq(mediaSources.id, mediaIdFromToken)).get()
            : undefined;

        if (!row) {
            row = await this.db.select().from(mediaSources).where(eq(mediaSources.managerUserId, userId)).get();
        }

        if (!row) return null;

        return {
            id: row.id,
            name: row.name,
            code: row.code,
            apiKey: row.apiKey ?? null,
            hmacSecret: row.hmacSecret ?? null,
            webhookUrl: row.webhookUrl ?? null,
            operationMode: row.operationMode,
            status: row.status,
            createdAt: row.createdAt,
        };
    }

    /** 기간 요약 — productType 별 (참여 수 + 비용 합계) */
    async getSummary(mediaId: number, from: string, to: string): Promise<StatsSummaryRow[]> {
        const rows = await this.db
            .select({
                productType: products.productType,
                count: sql<number>`COUNT(*)`.as("cnt"),
                cost: sql<number>`COALESCE(SUM(${mediaParticipations.unitCost}), 0)`.as("total_cost"),
            })
            .from(mediaParticipations)
            .innerJoin(orders, eq(mediaParticipations.orderId, orders.id))
            .innerJoin(products, eq(orders.productId, products.id))
            .where(and(
                eq(mediaParticipations.mediaId, mediaId),
                eq(mediaParticipations.status, "confirmed"),
                gte(mediaParticipations.createdAt, from),
                lte(mediaParticipations.createdAt, to + "T23:59:59"),
            )!)
            .groupBy(products.productType);

        return rows.map((r) => ({
            productType: r.productType,
            count: Number(r.count),
            cost: Number(r.cost),
        }));
    }

    /** 일별 통계 — (date × productType) bucket */
    async getDailyStats(mediaId: number, from: string, to: string): Promise<StatsDailyRow[]> {
        const dateExpr = sql<string>`substr(${mediaParticipations.createdAt}, 1, 10)`;
        const rows = await this.db
            .select({
                date: dateExpr.as("date"),
                productType: products.productType,
                count: sql<number>`COUNT(*)`.as("cnt"),
                cost: sql<number>`COALESCE(SUM(${mediaParticipations.unitCost}), 0)`.as("total_cost"),
            })
            .from(mediaParticipations)
            .innerJoin(orders, eq(mediaParticipations.orderId, orders.id))
            .innerJoin(products, eq(orders.productId, products.id))
            .where(and(
                eq(mediaParticipations.mediaId, mediaId),
                eq(mediaParticipations.status, "confirmed"),
                gte(mediaParticipations.createdAt, from),
                lte(mediaParticipations.createdAt, to + "T23:59:59"),
            )!)
            .groupBy(dateExpr, products.productType)
            .orderBy(dateExpr);

        return rows.map((r) => ({
            date: r.date,
            productType: r.productType,
            count: Number(r.count),
            cost: Number(r.cost),
        }));
    }
}
