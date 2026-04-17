import { and, eq, gte, lte, sql } from "drizzle-orm";
import { mediaParticipations, orders } from "@/lib/db/schema/orders";
import { products, productSubTypes } from "@/lib/db/schema/products";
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
    subTypeCode: string;
    subTypeName: string;
    productType: string;
    count: number;
    cost: number;
};

export type StatsDailyRow = {
    date: string;
    subTypeCode: string;
    subTypeName: string;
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

    /** 기간 요약 — 세부유형(subTypeCode) 별 (참여 수 + 비용 합계) */
    async getSummary(mediaId: number, from: string, to: string): Promise<StatsSummaryRow[]> {
        const subTypeCodeExpr = sql<string>`COALESCE(${products.subTypeCode}, 'unknown')`;
        const rows = await this.db
            .select({
                subTypeCode: subTypeCodeExpr.as("sub_type_code"),
                subTypeName: sql<string | null>`${productSubTypes.name}`.as("sub_type_name"),
                productType: products.productType,
                count: sql<number>`COUNT(*)`.as("cnt"),
                cost: sql<number>`COALESCE(SUM(${mediaParticipations.unitCost}), 0)`.as("total_cost"),
            })
            .from(mediaParticipations)
            .innerJoin(orders, eq(mediaParticipations.orderId, orders.id))
            .innerJoin(products, eq(orders.productId, products.id))
            .leftJoin(productSubTypes, and(
                eq(productSubTypes.productType, products.productType),
                eq(productSubTypes.code, products.subTypeCode),
            )!)
            .where(and(
                eq(mediaParticipations.mediaId, mediaId),
                eq(mediaParticipations.status, "confirmed"),
                gte(mediaParticipations.createdAt, from),
                lte(mediaParticipations.createdAt, to + "T23:59:59"),
            )!)
            .groupBy(subTypeCodeExpr, products.productType, productSubTypes.name);

        return rows.map((r) => ({
            subTypeCode: r.subTypeCode,
            subTypeName: r.subTypeName ?? r.subTypeCode,
            productType: r.productType,
            count: Number(r.count),
            cost: Number(r.cost),
        }));
    }

    /** 일별 통계 — (date × subTypeCode) bucket */
    async getDailyStats(mediaId: number, from: string, to: string): Promise<StatsDailyRow[]> {
        const dateExpr = sql<string>`substr(${mediaParticipations.createdAt}, 1, 10)`;
        const subTypeCodeExpr = sql<string>`COALESCE(${products.subTypeCode}, 'unknown')`;
        const rows = await this.db
            .select({
                date: dateExpr.as("date"),
                subTypeCode: subTypeCodeExpr.as("sub_type_code"),
                subTypeName: sql<string | null>`${productSubTypes.name}`.as("sub_type_name"),
                productType: products.productType,
                count: sql<number>`COUNT(*)`.as("cnt"),
                cost: sql<number>`COALESCE(SUM(${mediaParticipations.unitCost}), 0)`.as("total_cost"),
            })
            .from(mediaParticipations)
            .innerJoin(orders, eq(mediaParticipations.orderId, orders.id))
            .innerJoin(products, eq(orders.productId, products.id))
            .leftJoin(productSubTypes, and(
                eq(productSubTypes.productType, products.productType),
                eq(productSubTypes.code, products.subTypeCode),
            )!)
            .where(and(
                eq(mediaParticipations.mediaId, mediaId),
                eq(mediaParticipations.status, "confirmed"),
                gte(mediaParticipations.createdAt, from),
                lte(mediaParticipations.createdAt, to + "T23:59:59"),
            )!)
            .groupBy(dateExpr, subTypeCodeExpr, products.productType, productSubTypes.name)
            .orderBy(dateExpr);

        return rows.map((r) => ({
            date: r.date,
            subTypeCode: r.subTypeCode,
            subTypeName: r.subTypeName ?? r.subTypeCode,
            productType: r.productType,
            count: Number(r.count),
            cost: Number(r.cost),
        }));
    }
}
