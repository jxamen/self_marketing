import { eq, and, count, desc, sql } from "drizzle-orm";
import { orders, orderFieldValues, orderMediaAllocations } from "@/lib/db/schema/orders";
import { products } from "@/lib/db/schema/products";
import { productMediaMappings, mediaProductSettings } from "@/lib/db/schema/media";
import type { Database } from "@/lib/db";
import { OrderError } from "./order.service";

/**
 * 주문 세부 주문서(order_media_allocations) 관리.
 * - running 전이 시 자동 생성 (ensureAllocations)
 * - HQ 어드민 전용 CRUD (create/update/delete)
 */
export class OrderAllocationService {
    constructor(private db: Database) {}

    /**
     * 주문에 대해 product_media_mappings.weight 기반으로 매체별 allocation 을 생성.
     * 이미 생성된 경우(order_id 존재) 재실행하지 않음 (멱등성).
     *
     * **일수량 기준 할당** (2026-04-16 변경):
     *   daily         = order_field_values['daily_qty']
     *   ratio         = orders.fulfillment_ratio (%)
     *   days          = floor((endDate - startDate) / 1d) + 1
     *   real_quota    = daily × ratio% × days
     *   synth_quota   = totalQuantity − real_quota (Phase 3 합성 로그)
     *   dailyQuantity = floor(daily × ratio% × weight%)       ← 매체별 1일 캡
     *   allocated     = dailyQuantity × days                  ← 기간 전체 총 할당
     *
     * 주문 기간도 allocation 에 스냅샷.
     */
    async ensureAllocations(orderId: number, productId: number, totalQuantity: number) {
        const existing = await this.db
            .select({ cnt: count() })
            .from(orderMediaAllocations)
            .where(eq(orderMediaAllocations.orderId, orderId))
            .get();
        if ((existing?.cnt ?? 0) > 0) return;

        const order = await this.db.select({ fulfillmentRatio: orders.fulfillmentRatio })
            .from(orders).where(eq(orders.id, orderId)).get();
        const ratio = order?.fulfillmentRatio ?? 100;

        const fvRows = await this.db.select({ k: orderFieldValues.fieldKey, v: orderFieldValues.fieldValue })
            .from(orderFieldValues)
            .where(eq(orderFieldValues.orderId, orderId));
        const fv: Record<string, string> = {};
        for (const r of fvRows) fv[r.k] = r.v;

        const daily = Number(fv.daily_qty ?? "0") || 0;
        const startDate = fv.start_date ?? null;
        const endDate = fv.end_date ?? null;
        let days = 1;
        if (startDate && endDate) {
            const s = new Date(startDate);
            const e = new Date(endDate);
            const diff = Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
            if (Number.isFinite(diff) && diff > 0) days = diff;
        }

        const dailyReal = Math.floor((daily * ratio) / 100);
        const realQuota = dailyReal * days;
        const synthQuota = Math.max(0, totalQuantity - realQuota);

        const product = await this.db.select({ subTypeCode: products.subTypeCode })
            .from(products).where(eq(products.id, productId)).get();
        if (!product) return;

        const mappings = await this.db
            .select({
                mediaId: productMediaMappings.mediaId,
                weight: productMediaMappings.weight,
                unitCost: mediaProductSettings.unitPrice,
            })
            .from(productMediaMappings)
            .leftJoin(
                mediaProductSettings,
                and(
                    eq(mediaProductSettings.mediaId, productMediaMappings.mediaId),
                    product.subTypeCode
                        ? eq(mediaProductSettings.subTypeCode, product.subTypeCode)
                        : sql`1=0`,
                )!,
            )
            .where(and(
                eq(productMediaMappings.productId, productId),
                eq(productMediaMappings.isActive, 1),
            )!);

        await this.db.update(orders)
            .set({ realQuota, synthQuota, updatedAt: new Date().toISOString() })
            .where(eq(orders.id, orderId));

        if (mappings.length === 0 || dailyReal === 0) return;

        const weightSum = mappings.reduce((s, m) => s + m.weight, 0);
        if (weightSum === 0) return;

        // 일 할당을 weight 비율로 배분 + 라운딩 오차 보정 (가장 큰 가중치에 몰아줌)
        const allocs = mappings.map((m) => ({
            mediaId: m.mediaId,
            weight: m.weight,
            unitCost: m.unitCost ?? 0,
            dailyQuantity: Math.floor((dailyReal * m.weight) / weightSum),
        }));
        const dailyRemainder = dailyReal - allocs.reduce((s, a) => s + a.dailyQuantity, 0);
        if (dailyRemainder > 0) {
            const maxIdx = allocs.reduce((mi, a, i, arr) => a.weight > arr[mi].weight ? i : mi, 0);
            allocs[maxIdx].dailyQuantity += dailyRemainder;
        }

        const now = new Date().toISOString();
        await this.db.insert(orderMediaAllocations).values(
            allocs.map((a) => ({
                orderId,
                mediaId: a.mediaId,
                weight: a.weight,
                dailyQuantity: a.dailyQuantity,
                allocatedQuantity: a.dailyQuantity * days,
                consumedQuantity: 0,
                unitCost: a.unitCost,
                startDate,
                endDate,
                isActive: 1,
                createdAt: now,
                updatedAt: now,
            })),
        );
    }

    async listAllocationsByOrder(orderId: number) {
        return this.db.select().from(orderMediaAllocations)
            .where(eq(orderMediaAllocations.orderId, orderId))
            .orderBy(desc(orderMediaAllocations.weight));
    }

    /** 세부 주문서 신규 추가 — 이미 해당 매체에 allocation 이 있으면 에러 */
    async createAllocation(orderId: number, input: {
        mediaId: number;
        weight?: number;
        dailyQuantity: number;
        allocatedQuantity?: number;
        unitCost?: number;
        startDate?: string | null;
        endDate?: string | null;
        isActive?: number;
    }) {
        const order = await this.db.select({
            id: orders.id,
            productId: orders.productId,
        }).from(orders).where(eq(orders.id, orderId)).get();
        if (!order) throw new OrderError("NOT_FOUND", "주문을 찾을 수 없습니다");

        const dup = await this.db.select({ id: orderMediaAllocations.id })
            .from(orderMediaAllocations)
            .where(and(eq(orderMediaAllocations.orderId, orderId), eq(orderMediaAllocations.mediaId, input.mediaId))!)
            .get();
        if (dup) throw new OrderError("DUPLICATE_MEDIA", "이미 해당 매체의 세부 주문서가 존재합니다");

        const fvRows = await this.db.select({ k: orderFieldValues.fieldKey, v: orderFieldValues.fieldValue })
            .from(orderFieldValues).where(eq(orderFieldValues.orderId, orderId));
        const fv: Record<string, string> = {};
        for (const r of fvRows) fv[r.k] = r.v;
        const startDate = input.startDate !== undefined ? input.startDate : (fv.start_date ?? null);
        const endDate = input.endDate !== undefined ? input.endDate : (fv.end_date ?? null);
        let days = 1;
        if (startDate && endDate) {
            const s = new Date(startDate); const e = new Date(endDate);
            const d = Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
            if (Number.isFinite(d) && d > 0) days = d;
        }

        const product = await this.db.select({ subTypeCode: products.subTypeCode })
            .from(products).where(eq(products.id, order.productId)).get();
        let unitCost = input.unitCost ?? 0;
        if (input.unitCost === undefined && product?.subTypeCode) {
            const setting = await this.db.select({ unitPrice: mediaProductSettings.unitPrice })
                .from(mediaProductSettings)
                .where(and(
                    eq(mediaProductSettings.mediaId, input.mediaId),
                    eq(mediaProductSettings.subTypeCode, product.subTypeCode),
                )!)
                .get();
            if (setting) unitCost = setting.unitPrice;
        }

        const allocatedQuantity = input.allocatedQuantity ?? input.dailyQuantity * days;
        const now = new Date().toISOString();
        const [created] = await this.db.insert(orderMediaAllocations).values({
            orderId,
            mediaId: input.mediaId,
            weight: input.weight ?? 0,
            dailyQuantity: Math.max(0, input.dailyQuantity),
            allocatedQuantity: Math.max(0, allocatedQuantity),
            consumedQuantity: 0,
            unitCost,
            startDate,
            endDate,
            isActive: input.isActive ?? 1,
            createdAt: now,
            updatedAt: now,
        }).returning();
        return created;
    }

    /** 세부 주문서 삭제 — 이미 참여가 있으면 차단 */
    async deleteAllocation(allocationId: number) {
        const row = await this.db.select({ id: orderMediaAllocations.id, consumed: orderMediaAllocations.consumedQuantity })
            .from(orderMediaAllocations).where(eq(orderMediaAllocations.id, allocationId)).get();
        if (!row) throw new OrderError("NOT_FOUND", "세부 주문서를 찾을 수 없습니다");
        if (row.consumed > 0) throw new OrderError("HAS_PARTICIPATIONS", `이미 ${row.consumed}건의 참여가 있어 삭제할 수 없습니다. 중지 처리만 가능합니다.`);

        await this.db.delete(orderMediaAllocations).where(eq(orderMediaAllocations.id, allocationId));
        return { id: allocationId };
    }

    /** 세부 주문서 수정 — daily_quantity/allocated_quantity/unit_cost/isActive/start/end */
    async updateAllocation(allocationId: number, input: {
        dailyQuantity?: number;
        allocatedQuantity?: number;
        unitCost?: number;
        startDate?: string | null;
        endDate?: string | null;
        isActive?: number;
        weight?: number;
    }) {
        const row = await this.db.select().from(orderMediaAllocations)
            .where(eq(orderMediaAllocations.id, allocationId)).get();
        if (!row) throw new OrderError("NOT_FOUND", "세부 주문서를 찾을 수 없습니다");

        const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
        if (input.dailyQuantity !== undefined) patch.dailyQuantity = Math.max(0, input.dailyQuantity);
        if (input.allocatedQuantity !== undefined) {
            if (input.allocatedQuantity < row.consumedQuantity) {
                throw new OrderError("INVALID_QUANTITY", `할당 수량(${input.allocatedQuantity})은 이미 소진된 수량(${row.consumedQuantity}) 이상이어야 합니다`);
            }
            patch.allocatedQuantity = input.allocatedQuantity;
        }
        if (input.unitCost !== undefined) patch.unitCost = Math.max(0, input.unitCost);
        if (input.startDate !== undefined) patch.startDate = input.startDate;
        if (input.endDate !== undefined) patch.endDate = input.endDate;
        if (input.isActive !== undefined) patch.isActive = input.isActive;
        if (input.weight !== undefined) patch.weight = input.weight;

        const [updated] = await this.db.update(orderMediaAllocations).set(patch)
            .where(eq(orderMediaAllocations.id, allocationId)).returning();
        return updated;
    }
}
