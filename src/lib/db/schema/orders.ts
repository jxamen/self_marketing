import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 주문 상태 ───

export const ORDER_STATUSES = [
    "pending",
    "reserved",
    "running",
    "completed",
    "canceled",
    "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

// ─── 주문 트랙 ───

export const ORDER_TRACKS = ["standard", "reviewer"] as const;
export type OrderTrack = (typeof ORDER_TRACKS)[number];

// ─── 주문 ───

export const orders = sqliteTable("orders", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    distributorId: integer("distributor_id").notNull(),
    clientId: text("client_id").notNull(),
    productId: integer("product_id").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: real("unit_price").notNull(),
    totalPrice: real("total_price").notNull(),
    status: text("status").notNull().default("pending"),

    // HQ 전용 — 외부 비노출 (Phase 3에서 활용)
    realQuota: integer("real_quota"),
    synthQuota: integer("synth_quota"),
    fulfillmentRatio: real("fulfillment_ratio"),
    distributionPolicy: text("distribution_policy"),     // JSON
    seed: text("seed"),

    track: text("track").notNull().default("standard"),

    // 실행기간 — 매체 미션 리스트 노출 시점 결정
    startDate: text("start_date"),                  // ISO date. null = 즉시 시작
    endDate: text("end_date"),                      // ISO date. null = 무기한

    canceledAt: text("canceled_at"),
    cancelReason: text("cancel_reason"),
    completedAt: text("completed_at"),

    createdBy: text("created_by").notNull(),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_orders_distributor").on(table.distributorId),
    index("idx_orders_client").on(table.clientId),
    index("idx_orders_product").on(table.productId),
    index("idx_orders_status").on(table.status),
    index("idx_orders_created").on(table.createdAt),
]);

// ─── 주문별 동적 필드 입력값 ───

export const orderFieldValues = sqliteTable("order_field_values", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull(),
    fieldKey: text("field_key").notNull(),
    fieldValue: text("field_value").notNull(),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_ofv_order_key").on(table.orderId, table.fieldKey),
    index("idx_ofv_order").on(table.orderId),
]);

// ─── 주문 × 매체 할당 (미션 송출 단위) ───

export const orderMediaAllocations = sqliteTable("order_media_allocations", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull(),
    mediaId: integer("media_id").notNull(),
    weight: integer("weight").notNull(),                 // 스냅샷 (주문 시점의 product_media_mappings.weight)
    // 일 할당 수량 — floor(daily_qty × fulfillment_ratio% × weight%)
    dailyQuantity: integer("daily_quantity").notNull().default(0),
    allocatedQuantity: integer("allocated_quantity").notNull(),  // 기간 전체 총 할당 (dailyQuantity × days)
    consumedQuantity: integer("consumed_quantity").notNull().default(0),
    unitCost: real("unit_cost").notNull(),               // 스냅샷 (media_product_settings.unitPrice)
    // 실행 기간 스냅샷 (주문 기간 복사)
    startDate: text("start_date"),
    endDate: text("end_date"),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_oma_order_media").on(table.orderId, table.mediaId),
    index("idx_oma_order").on(table.orderId),
    index("idx_oma_media").on(table.mediaId),
    index("idx_oma_active").on(table.isActive),
]);

// ─── 매체 참여 로그 (append-only) ───

export const mediaParticipations = sqliteTable("media_participations", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    allocationId: integer("allocation_id").notNull(),
    orderId: integer("order_id").notNull(),
    mediaId: integer("media_id").notNull(),
    externalUserKey: text("external_user_key"),          // 매체 측 사용자 식별자 (uk, pubKey 의 uk 등)
    externalTransactionId: text("external_transaction_id"),  // 매체 측 거래 ID (중복방지)
    unitCost: real("unit_cost").notNull(),                // 참여 시점의 스냅샷 단가
    status: text("status", { enum: ["confirmed", "pending", "rejected"] }).notNull().default("confirmed"),
    ipAddress: text("ip_address"),
    rawPayload: text("raw_payload"),                       // JSON — 참여 시 수신한 원본
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_mp_allocation").on(table.allocationId),
    index("idx_mp_order").on(table.orderId),
    index("idx_mp_media").on(table.mediaId),
    index("idx_mp_created").on(table.createdAt),
    uniqueIndex("idx_mp_media_tx").on(table.mediaId, table.externalTransactionId),
]);
