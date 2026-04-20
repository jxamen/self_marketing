import { eq, and, desc, count, sql, or, like, gte, lte, ne } from "drizzle-orm";
import { orders, orderFieldValues } from "@/lib/db/schema/orders";
import { products, productTypes, productFields, productFieldGroups, productSubTypes } from "@/lib/db/schema/products";
import { missionPages } from "@/lib/db/schema/mission-pages";
import { users } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import type { CreateOrderInput, UpdateOrderInput, OrderListQuery, CancelOrderInput } from "./order.types";
import { CreditService } from "@/lib/services/charge/credit.service";
import { OrderAllocationService } from "./order-allocation.service";
import { evaluateCondition } from "@/lib/utils/field-condition";

export class OrderService {
    private creditService: CreditService;
    private allocationService: OrderAllocationService;

    constructor(private db: Database) {
        this.creditService = new CreditService(db);
        this.allocationService = new OrderAllocationService(db);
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
                .leftJoin(products, eq(orders.productId, products.id))
                .leftJoin(users, sql`${users.id} = CAST(${orders.clientId} AS INTEGER)`)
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
                productTypeCode: products.productType,
                productTitle: products.title,
                subTypeCode: products.subTypeCode,
                subTypeName: productSubTypes.name,
                clientName: users.name,
                distributorName,
            })
            .from(orders)
            .leftJoin(products, eq(orders.productId, products.id))
            .leftJoin(productTypes, eq(products.productType, productTypes.code))
            .leftJoin(productSubTypes, and(
                eq(productSubTypes.productType, products.productType),
                eq(productSubTypes.code, products.subTypeCode),
            )!)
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

        // 상품 연결된 미션 페이지 우선. 없으면 product 미연결(null) 중 최신 (fallback).
        const missionPage = await this.db
            .select({ id: missionPages.id })
            .from(missionPages)
            .where(and(
                eq(missionPages.productId, order.productId),
                ne(missionPages.status, "archived"),
            )!)
            .orderBy(desc(missionPages.id))
            .get()
            ?? await this.db
                .select({ id: missionPages.id })
                .from(missionPages)
                .where(and(
                    sql`${missionPages.productId} IS NULL`,
                    ne(missionPages.status, "archived"),
                )!)
                .orderBy(desc(missionPages.id))
                .get();

        return {
            ...order,
            fieldValues,
            fieldDefs,
            fieldGroups,
            missionPageId: missionPage?.id ?? null,
        };
    }

    // ─── 주문 생성 ───

    async createOrder(input: CreateOrderInput, createdBy: string) {
        const product = await this.db
            .select()
            .from(products)
            .where(eq(products.id, input.productId))
            .get();

        if (!product || product.isActive === 0) {
            throw new OrderError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없거나 비활성 상태입니다");
        }

        if (input.quantity < product.minQuantity || input.quantity > product.maxQuantity) {
            const unit = product.quantityMode === "total" ? "명" : "건";
            throw new OrderError(
                "INVALID_QUANTITY",
                `주문 수량은 ${product.minQuantity}~${product.maxQuantity}${unit} 사이여야 합니다`,
            );
        }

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

        if (input.unitPrice < product.minPrice) {
            throw new OrderError(
                "INVALID_PRICE",
                `단가는 최소 판매가(${product.minPrice.toLocaleString()}원) 이상이어야 합니다`,
            );
        }

        const totalPrice = input.quantity * input.unitPrice;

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
            if (!evaluateCondition(field.conditionJson, fieldValues)) continue;
            if (field.isRequired === 1 && !fieldValues[field.fieldKey]) {
                throw new OrderError(
                    "MISSING_FIELD",
                    `필수 입력 필드 '${field.label}'이(가) 누락되었습니다`,
                );
            }
        }

        await this.creditService.debitOrder(
            input.clientId,
            "client",
            totalPrice,
            "pending",
            createdBy,
        );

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

        if ((status === "reserved" || status === "running") && order.status !== "pending" && order.status !== "reserved") {
            throw new OrderError("INVALID_STATUS", "검수 대기 또는 예약 상태에서만 변경 가능합니다");
        }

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
            await this.allocationService.ensureAllocations(updated.id, updated.productId, updated.quantity);
        }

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
