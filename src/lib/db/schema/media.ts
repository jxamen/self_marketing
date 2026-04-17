import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 매체 소스 ───

export const mediaSources = sqliteTable("media_sources", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    code: text("code").notNull().unique(),
    adapterType: text("adapter_type", {
        enum: ["PULL", "PUSH", "HYBRID"],
    }).notNull(),
    apiEndpoint: text("api_endpoint"),
    apiKey: text("api_key"),
    apiSecret: text("api_secret"),
    webhookUrl: text("webhook_url"),
    hmacSecret: text("hmac_secret"),
    offerwall: integer("offerwall").notNull().default(0),
    fetchInterval: integer("fetch_interval").notNull().default(300),
    fieldMappingJson: text("field_mapping_json"),
    configJson: text("config_json"),
    operationMode: text("operation_mode", {
        enum: ["self", "partner"],
    }).notNull().default("self"),
    allowedIps: text("allowed_ips"),
    managerUserId: integer("manager_user_id"),
    status: text("status", {
        enum: ["inactive", "active", "suspended"],
    }).notNull().default("inactive"),
    killSwitch: integer("kill_switch").notNull().default(0),
    healthStatus: text("health_status", {
        enum: ["healthy", "degraded", "unhealthy", "timeout", "unknown"],
    }).notNull().default("unknown"),
    lastHealthCheck: text("last_health_check"),
    failureCount: integer("failure_count").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: integer("created_by"),
    updatedBy: integer("updated_by"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_media_sources_status").on(table.status),
    index("idx_media_sources_adapter").on(table.adapterType),
    index("idx_media_sources_sort").on(table.sortOrder),
]);

// ─── 매체 × 세부유형 설정 (단가/정렬/참여) ───

export const mediaProductSettings = sqliteTable("media_product_settings", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    mediaId: integer("media_id").notNull(),
    subTypeCode: text("sub_type_code").notNull(),
    productTypeCode: text("product_type_code").notNull(),
    apiEnabled: integer("api_enabled").notNull().default(1),
    sortMethod: text("sort_method", {
        enum: ["sequential", "random", "place_sort", "least_participation"],
    }).notNull().default("sequential"),
    dailyMaxParticipation: integer("daily_max_participation").notNull().default(5),
    rejoinLimitDays: integer("rejoin_limit_days").notNull().default(1),
    unitPrice: real("unit_price").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_mps_media_subtype").on(table.mediaId, table.subTypeCode),
    index("idx_mps_media").on(table.mediaId),
    index("idx_mps_subtype").on(table.subTypeCode),
]);

// ─── 매체 × 상품 포스트백 페이로드 필드 ───
// (매체, 상품) 조합마다 페이로드 필드 세트. value_source 에 따라 값 출처가 달라진다.
// - static: static_value 그대로
// - computed: computed_key 로 시스템 계산 (order_id, participation_id, now_iso, hmac_sig 등)
// - from_product_field: product_fields.field_key 참조 (transform 적용 가능)

export const mediaPayloadFields = sqliteTable("media_payload_fields", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    mediaId: integer("media_id").notNull(),
    productId: integer("product_id").notNull(),
    fieldKey: text("field_key").notNull(),
    label: text("label").notNull(),
    fieldType: text("field_type").notNull(),
    isRequired: integer("is_required").notNull().default(0),
    valueSource: text("value_source", {
        enum: ["static", "computed", "from_product_field"],
    }).notNull().default("static"),
    staticValue: text("static_value"),
    computedKey: text("computed_key"),
    productFieldKey: text("product_field_key"),
    transform: text("transform"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_mpf_media").on(table.mediaId),
    index("idx_mpf_product").on(table.productId),
    uniqueIndex("idx_mpf_media_product_key").on(table.mediaId, table.productId, table.fieldKey),
]);

// ─── 매체 미션 리스트 응답 필드 (매체별로 요구 JSON 구조가 다름) ───

export const mediaMissionFields = sqliteTable("media_mission_fields", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    mediaId: integer("media_id").notNull(),
    productId: integer("product_id"), // null = 전역 기본값
    fieldKey: text("field_key").notNull(),
    label: text("label"),
    fieldType: text("field_type").notNull().default("STRING"),
    isRequired: integer("is_required").notNull().default(0),
    valueSource: text("value_source", {
        enum: ["static", "computed", "from_product_field"],
    }).notNull().default("static"),
    staticValue: text("static_value"),
    computedKey: text("computed_key"),
    productFieldKey: text("product_field_key"),
    transform: text("transform"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_mmf_media").on(table.mediaId),
    index("idx_mmf_product").on(table.productId),
]);

// ─── 상품 × 매체 매핑 (weighted 분배) ───

export const productMediaMappings = sqliteTable("product_media_mappings", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull(),
    mediaId: integer("media_id").notNull(),
    weight: integer("weight").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_pmm_product").on(table.productId),
    index("idx_pmm_media").on(table.mediaId),
    uniqueIndex("idx_pmm_product_media").on(table.productId, table.mediaId),
]);
