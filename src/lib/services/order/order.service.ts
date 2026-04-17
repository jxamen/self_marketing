import { eq, and, desc, count, sql, or, like, gte, lte } from "drizzle-orm";
import { orders, orderFieldValues, orderMediaAllocations } from "@/lib/db/schema/orders";
import { products, productTypes } from "@/lib/db/schema/products";
import { productFields, productFieldGroups } from "@/lib/db/schema/products";
import { productMediaMappings, mediaProductSettings } from "@/lib/db/schema/media";
import { users } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import type { CreateOrderInput, UpdateOrderInput, OrderListQuery, CancelOrderInput } from "./order.types";
import { CreditService } from "@/lib/services/charge/credit.service";
import { evaluateCondition } from "@/lib/utils/field-condition";

export class OrderService {
    private creditService: CreditService;

    constructor(private db: Database) {
        this.creditService = new CreditService(db);
    }

    // ─── 주문 목록 ───

    async listOrders(query: OrderListQuery) {
        const { page, perPage, status, distributorId, clientId, productId, productType, subTypeCode, dateFrom, dateTo, search } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (status) conditions.push(eq(orders.status, status));
        if (distributorId) conditions.push(eq(orders.distributorId, distributorId));
        if (clientId) conditions.push(eq(orders.clientId, clientId));
        if (productId) conditions.push(eq(orders.productId, productId));
        if (productType) conditions.push(eq(products.productType, productType));
        if (subTypeCode) conditions.push(eq(products.subTypeCode, subTypeCode));
        if (dateFrom) conditions.push(gte(orders.createdAt, dateFrom));
        if (dateTo) conditions.push(lte(orders.createdAt, dateTo + "T23:59:59"));
        if (search) {
            conditions.push(
                or(
                    like(users.name, `%${search}%`),
                    like(orders.clientId, `%${search}%`),
                    like(products.title, `%${search}%`),
                    sql`${orders.distributorId} IN (SELECT id FROM distributors WHERE name LIKE ${'%' + search + '%'})`,
                    sql`${orders.id} IN (SELECT order_id FROM order_field_values WHERE field_key = 'keyword' AND field_value LIKE ${'%' + search + '%'})`,
                )!,
            );
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        // 서브쿼리
        const distributorName = sql<string>`(SELECT ${users.name} FROM ${users} WHERE ${users.distributorId} = ${orders.distributorId} AND ${users.role} = 'ds_admin' LIMIT 1)`.as("distributorName");
        const startDate = sql<string>`(SELECT field_value FROM order_field_values WHERE order_id = ${orders.id} AND field_key = 'start_date' LIMIT 1)`.as("startDate");
        const endDate = sql<string>`(SELECT field_value FROM order_field_values WHERE order_id = ${orders.id} AND field_key = 'end_date' LIMIT 1)`.as("endDate");
        const dailyQty = sql<string>`(SELECT field_value FROM order_field_values WHERE order_id = ${orders.id} AND field_key = 'daily_qty' LIMIT 1)`.as("dailyQty");
        const keyword = sql<string>`(SELECT field_value FROM order_field_values WHERE order_id = ${orders.id} AND field_key = 'keyword' LIMIT 1)`.as("keyword");
        // 참여 수량(실제 소진) = 모든 세부 주문서 consumed_quantity 합. allocation 이 없으면 0.
        const participatedQuantity = sql<number>`COALESCE((SELECT SUM(consumed_quantity) FROM order_media_allocations WHERE order_id = ${orders.id}), 0)`.as("participatedQuantity");

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    id: orders.id,
                    distributorId: orders.distributorId,
                    clientId: orders.clientId,
                    productId: orders.productId,
                    quantity: orders.quantity,
                    unitPrice: orders.unitPrice,
                    totalPrice: orders.totalPrice,
                    status: orders.status,
                    track: orders.track,
                    canceledAt: orders.canceledAt,
                    cancelReason: orders.cancelReason,
                    completedAt: orders.completedAt,
                    createdAt: orders.createdAt,
                    productType: productTypes.name,
                    productTitle: products.title,
                    clientName: users.name,
                    distributorName,
                    startDate,
                    endDate,
                    dailyQty,
                    keyword,
                    participatedQuantity,
                })
                .from(orders)
                .leftJoin(products, eq(orders.productId, products.id))
                .leftJoin(productTypes, eq(products.productType, productTypes.code))
                .leftJoin(users, sql`${users.id} = CAST(${orders.clientId} AS INTEGER)`)
                .where(where)
                .orderBy(desc(orders.id))
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(orders)
                .where(where)
                .get(),
        ]);

        return {
            data: rows,
            total: totalResult?.cnt ?? 0,
            page,
            perPage,
        };
    }

    // ─── 주문 상세 ───

    async getOrderById(id: number) {
        const distributorName = sql<string>`(SELECT ${users.name} FROM ${users} WHERE ${users.distributorId} = ${orders.distributorId} AND ${users.role} = 'ds_admin' LIMIT 1)`.as("distributorName");

        const order = await this.db
            .select({
                id: orders.id,
                distributorId: orders.distributorId,
                clientId: orders.clientId,
                productId: orders.productId,
                quantity: orders.quantity,
                unitPrice: orders.unitPrice,
                totalPrice: orders.totalPrice,
                status: orders.status,
                track: orders.track,
                fulfillmentRatio: orders.fulfillmentRatio,
                canceledAt: orders.canceledAt,
                cancelReason: orders.cancelReason,
                completedAt: orders.completedAt,
                createdBy: orders.createdBy,
                createdAt: orders.createdAt,
                updatedAt: orders.updatedAt,
                productType: productTypes.name,
                productTitle: products.title,
                clientName: users.name,
                distributorName,
            })
            .from(orders)
            .leftJoin(products, eq(orders.productId, products.id))
            .leftJoin(productTypes, eq(products.productType, productTypes.code))
            .leftJoin(users, sql`${users.id} = CAST(${orders.clientId} AS INTEGER)`)
            .where(eq(orders.id, id))
            .get();

        if (!order) return null;

        const [fieldValues, fieldDefs] = await Promise.all([
            this.db
                .select()
                .from(orderFieldValues)
                .where(eq(orderFieldValues.orderId, id)),
            this.db
                .select({
                    fieldKey: productFields.fieldKey,
                    fieldType: productFields.fieldType,
                    label: productFields.label,
                    isRequired: productFields.isRequired,
                    conditionJson: productFields.conditionJson,
                    groupId: productFields.groupId,
                    sortOrder: productFields.sortOrder,
                })
                .from(productFields)
                .where(and(
                    eq(productFields.productId, order.productId),
                    eq(productFields.isActive, 1),
                ))
                .orderBy(productFields.sortOrder),
        ]);

        // 필드 그룹 조회
        const fieldGroups = await this.db
            .select({
                id: productFieldGroups.id,
                code: productFieldGroups.code,
                name: productFieldGroups.name,
                isSystem: productFieldGroups.isSystem,
                sortOrder: productFieldGroups.sortOrder,
            })
            .from(productFieldGroups)
            .where(eq(productFieldGroups.productId, order.productId))
            .orderBy(productFieldGroups.sortOrder);

        return { ...order, fieldValues, fieldDefs, fieldGroups };
    }

    // ─── 주문 생성 ───

    async createOrder(input: CreateOrderInput, createdBy: string) {
        // 1. 상품 존재 + 활성 확인
        const product = await this.db
            .select()
            .from(products)
            .where(eq(products.id, input.productId))
            .get();

        if (!product || product.isActive === 0) {
            throw new OrderError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없거나 비활성 상태입니다");
        }

        // 2. 수량 범위 검증
        if (input.quantity < product.minQuantity || input.quantity > product.maxQuantity) {
            const unit = product.quantityMode === "total" ? "명" : "건";
            throw new OrderError(
                "INVALID_QUANTITY",
                `주문 수량은 ${product.minQuantity}~${product.maxQuantity}${unit} 사이여야 합니다`,
            );
        }

        // 2-1. 일 최소 주문 수량 검증 (daily 모드 + minDailyQuantity > 0)
        if (product.quantityMode !== "total" && product.minDailyQuantity > 0) {
            const dailyQtyRaw = input.fieldValues?.["daily_qty"];
            const dailyQty = dailyQtyRaw ? Number(dailyQtyRaw) : 0;
            if (dailyQty > 0 && dailyQty < product.minDailyQuantity) {
                throw new OrderError(
                    "INVALID_DAILY_QUANTITY",
                    `일 최소 주문 수량은 ${product.minDailyQuantity}건입니다`,
                );
            }
        }

        // 3. 단가 검증 (최소 판매가 이상)
        if (input.unitPrice < product.minPrice) {
            throw new OrderError(
                "INVALID_PRICE",
                `단가는 최소 판매가(${product.minPrice.toLocaleString()}원) 이상이어야 합니다`,
            );
        }

        const totalPrice = input.quantity * input.unitPrice;

        // 4. 동적 필드 검증
        const requiredFields = await this.db
            .select()
            .from(productFields)
            .where(
                and(
                    eq(productFields.productId, input.productId),
                    eq(productFields.isActive, 1),
                ),
            );

        const fieldValues = input.fieldValues ?? {};

        for (const field of requiredFields) {
            // 조건부 노출 false 인 필드는 필수 검증 스킵
            if (!evaluateCondition(field.conditionJson, fieldValues)) continue;
            if (field.isRequired === 1 && !fieldValues[field.fieldKey]) {
                throw new OrderError(
                    "MISSING_FIELD",
                    `필수 입력 필드 '${field.label}'이(가) 누락되었습니다`,
                );
            }
        }

        // 5. 크레딧 차감 (잔액 부족 시 CreditError throw)
        await this.creditService.debitOrder(
            input.clientId,
            "client",
            totalPrice,
            "pending",       // 임시 — batch에서 orderId로 교체
            createdBy,
        );

        // 6. 주문 생성
        const now = new Date().toISOString();
        const [order] = await this.db
            .insert(orders)
            .values({
                distributorId: input.distributorId,
                clientId: input.clientId,
                productId: input.productId,
                quantity: input.quantity,
                unitPrice: input.unitPrice,
                totalPrice,
                status: "pending",
                fulfillmentRatio: product.defaultFulfillment,
                track: input.track ?? "standard",
                startDate: input.startDate ?? null,
                endDate: input.endDate ?? null,
                createdBy,
                createdAt: now,
                updatedAt: now,
            })
            .returning();

        // 7. 동적 필드값 저장
        const fieldEntries = Object.entries(fieldValues);
        if (fieldEntries.length > 0) {
            await this.db.insert(orderFieldValues).values(
                fieldEntries.map(([key, value]) => ({
                    orderId: order.id,
                    fieldKey: key,
                    fieldValue: value,
                    createdAt: now,
                })),
            );
        }

        return order;
    }

    // ─── 주문 수정 ───

    async updateOrder(id: number, input: UpdateOrderInput) {
        const order = await this.db
            .select()
            .from(orders)
            .where(eq(orders.id, id))
            .get();

        if (!order) {
            throw new OrderError("NOT_FOUND", "주문을 찾을 수 없습니다");
        }

        if (order.status === "canceled") {
            throw new OrderError("ALREADY_CANCELED", "취소된 주문은 수정할 수 없습니다");
        }

        if (order.status === "completed") {
            throw new OrderError("ALREADY_COMPLETED", "완료된 주문은 수정할 수 없습니다");
        }

        const now = new Date().toISOString();
        const quantity = input.quantity ?? order.quantity;
        const unitPrice = input.unitPrice ?? order.unitPrice;
        const totalPrice = quantity * unitPrice;

        const [updated] = await this.db
            .update(orders)
            .set({
                ...(input.distributorId !== undefined && { distributorId: input.distributorId }),
                ...(input.clientId !== undefined && { clientId: input.clientId }),
                ...(input.productId !== undefined && { productId: input.productId }),
                ...(input.quantity !== undefined && { quantity }),
                ...(input.unitPrice !== undefined && { unitPrice }),
                ...(input.track !== undefined && { track: input.track }),
                ...(input.startDate !== undefined && { startDate: input.startDate }),
                ...(input.endDate !== undefined && { endDate: input.endDate }),
                totalPrice,
                updatedAt: now,
            })
            .where(eq(orders.id, id))
            .returning();

        // 동적 필드값 업데이트
        if (input.fieldValues) {
            for (const [key, value] of Object.entries(input.fieldValues)) {
                const existing = await this.db
                    .select()
                    .from(orderFieldValues)
                    .where(and(eq(orderFieldValues.orderId, id), eq(orderFieldValues.fieldKey, key)))
                    .get();

                if (existing) {
                    await this.db.update(orderFieldValues)
                        .set({ fieldValue: value })
                        .where(eq(orderFieldValues.id, existing.id));
                } else {
                    await this.db.insert(orderFieldValues).values({
                        orderId: id,
                        fieldKey: key,
                        fieldValue: value,
                        createdAt: now,
                    });
                }
            }
        }

        return this.getOrderById(updated.id);
    }

    // ─── 주문 취소 (pending/reserved 상태) ───

    async cancelOrder(id: number, input: CancelOrderInput, performedBy: string) {
        const order = await this.db.select().from(orders).where(eq(orders.id, id)).get();
        if (!order) throw new OrderError("NOT_FOUND", "주문을 찾을 수 없습니다");
        if (order.status === "canceled" || order.status === "refunded") {
            throw new OrderError("INVALID_STATUS", "이미 취소/환불된 주문입니다");
        }
        if (order.status === "completed") {
            throw new OrderError("INVALID_STATUS", "종료된 주문은 취소할 수 없습니다");
        }

        const now = new Date().toISOString();

        // 진행 중(running) 취소 → 환불 처리
        if (order.status === "running") {
            const [updated] = await this.db.update(orders).set({
                status: "refunded", canceledAt: now, cancelReason: input.reason, updatedAt: now,
            }).where(eq(orders.id, id)).returning();

            await this.creditService.refund(order.clientId, "client", order.totalPrice, String(order.id), performedBy);
            return updated;
        }

        // 대기/예약 취소 → 단순 취소 + 크레딧 환불
        const [updated] = await this.db.update(orders).set({
            status: "canceled", canceledAt: now, cancelReason: input.reason, updatedAt: now,
        }).where(eq(orders.id, id)).returning();

        await this.creditService.refund(order.clientId, "client", order.totalPrice, String(order.id), performedBy);
        return updated;
    }

    // ─── 주문 상태 변경 ───
    // pending → reserved (승인, 시작일 전)
    // pending → running (승인, 시작일 도래)
    // reserved → running (시작일 도래)
    // running → completed (종료)

    /**
     * 여러 주문 일괄 승인. pending 만 대상.
     * start_date 가 오늘 이후면 reserved, 아니면 running.
     * 각 주문 처리 결과를 { ok: [...], failed: [{id, reason}] } 로 반환.
     */
    async bulkApprove(orderIds: number[]) {
        const ok: number[] = [];
        const failed: { id: number; reason: string }[] = [];
        const today = new Date().toISOString().slice(0, 10);

        for (const id of orderIds) {
            try {
                const order = await this.db.select().from(orders).where(eq(orders.id, id)).get();
                if (!order) { failed.push({ id, reason: "NOT_FOUND" }); continue; }
                if (order.status !== "pending") { failed.push({ id, reason: `SKIP_${order.status}` }); continue; }

                // start_date 조회 (동적 필드) — 없으면 running
                const sdRow = await this.db.select({ v: orderFieldValues.fieldValue })
                    .from(orderFieldValues)
                    .where(and(eq(orderFieldValues.orderId, id), eq(orderFieldValues.fieldKey, "start_date"))!)
                    .get();
                const startDate = sdRow?.v ?? null;
                const isFuture = startDate && startDate > today;
                const next: "reserved" | "running" = isFuture ? "reserved" : "running";

                await this.updateStatus(id, next);
                ok.push(id);
            } catch (e) {
                const msg = e instanceof OrderError ? e.code : "ERROR";
                failed.push({ id, reason: msg });
            }
        }
        return { ok, failed };
    }

    async updateStatus(id: number, status: "reserved" | "running" | "completed") {
        const order = await this.db.select().from(orders).where(eq(orders.id, id)).get();
        if (!order) throw new OrderError("NOT_FOUND", "주문을 찾을 수 없습니다");

        const TERMINAL = ["canceled", "refunded", "completed"];
        if (TERMINAL.includes(order.status)) {
            throw new OrderError("INVALID_STATUS", `${order.status} 상태의 주문은 변경할 수 없습니다`);
        }

        // 승인 (pending → reserved 또는 running)
        if ((status === "reserved" || status === "running") && order.status !== "pending" && order.status !== "reserved") {
            throw new OrderError("INVALID_STATUS", "검수 대기 또는 예약 상태에서만 변경 가능합니다");
        }

        // 종료 (running → completed)
        if (status === "completed" && order.status !== "running") {
            throw new OrderError("INVALID_STATUS", "진행 중인 주문만 종료 처리 가능합니다");
        }

        const now = new Date().toISOString();
        const setValues: Record<string, string> = { status, updatedAt: now };
        if (status === "completed") setValues.completedAt = now;

        const [updated] = await this.db
            .update(orders)
            .set(setValues)
            .where(eq(orders.id, id))
            .returning();

        // running 진입 시 allocation 자동 생성 (이미 있으면 skip)
        if (status === "running" && order.status !== "running") {
            await this.ensureAllocations(updated.id, updated.productId, updated.quantity);
        }

        return updated;
    }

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

        // 동적 필드에서 daily_qty / start_date / end_date 조회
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

        // 수량 필드 갱신 (allocation 미생성이어도)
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

    // ─── allocation 조회 (주문 상세 내 매체별 진행 상황) ───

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

        // 주문 기간 + unit_cost 기본값 lookup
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

export class OrderError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "OrderError";
    }
}
