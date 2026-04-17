import { sqliteTable, text, integer, real, uniqueIndex, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 상품 유형 (대분류 — DB 관리) ───

export const productTypes = sqliteTable("product_types", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    hasFulfillment: integer("has_fulfillment").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// 초기 타입 코드 (Zod 검증에서 DB 조회 전 빠른 체크용, 실제는 DB가 source of truth)
export const PRODUCT_TYPES = [
    "REWARD",
    "EXPERIENCE",
    "SNS",
    "BLOG_REVIEW",
] as const;

export type ProductType = string;

// ─── 세부 유형 (DB 관리 — 관리자가 추가/수정 가능) ───

export const productSubTypes = sqliteTable("product_sub_types", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productType: text("product_type").notNull(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_pst_type_code").on(table.productType, table.code),
    index("idx_pst_type_order").on(table.productType, table.sortOrder),
]);

// ─── 상품 ───

export const products = sqliteTable("products", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productType: text("product_type").notNull(),
    subTypeCode: text("sub_type_code"),
    title: text("title").notNull(),
    description: text("description"),
    baseCost: real("base_cost").notNull(),
    minPrice: real("min_price").notNull(),
    minQuantity: integer("min_quantity").notNull().default(10),
    maxQuantity: integer("max_quantity").notNull().default(10000),
    minDays: integer("min_days").notNull().default(1),
    // 수량 모델: daily=일수량×기간 (REWARD/BLOG_REVIEW), total=총 모집 수 (EXPERIENCE)
    quantityMode: text("quantity_mode", { enum: ["daily", "total"] }).notNull().default("daily"),
    // 일 최소 주문 수량 (daily 모드 전용. 0=제한 없음)
    minDailyQuantity: integer("min_daily_quantity").notNull().default(0),
    // 동적 필드 렌더 모드: inline=한 페이지에 모든 그룹, step=그룹별 스텝 위저드
    fieldRenderMode: text("field_render_mode", { enum: ["inline", "step"] }).notNull().default("inline"),
    defaultFulfillment: real("default_fulfillment").notNull().default(100.0),
    // ── 접수/진행 스케줄 설정 (상품별 영업일 규칙) ──
    // 일일 접수 마감 시간(0~23시, KST). null 이면 마감 없음(24시간 접수).
    dailyCutoffHour: integer("daily_cutoff_hour"),
    // 주말(토·일) 접수/진행 허용 여부. 0=제외, 1=허용.
    processWeekends: integer("process_weekends").notNull().default(1),
    // 공휴일 접수/진행 허용 여부. 0=제외, 1=허용.
    processHolidays: integer("process_holidays").notNull().default(1),
    // 접수일로부터 진행 시작까지의 영업일 지연(0=당일, 1=익일, 2=모레...).
    processingLagDays: integer("processing_lag_days").notNull().default(0),
    // 미션 시작 방식 가중치 배열 (JSON): [{"methodCode":"naver_app_random","weight":50},...]
    // 합계 100 강제(서비스 검증). null 이면 기본 방식 사용.
    startMethodRatios: text("start_method_ratios"),
    isActive: integer("is_active").notNull().default(1),
    createdBy: integer("created_by"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_products_product_type").on(table.productType),
    index("idx_products_sub_type").on(table.subTypeCode),
    index("idx_products_active").on(table.isActive),
]);

// ─── 상품별 동적 입력 필드 정의 ───

export const FIELD_TYPES = [
    "TEXT",
    "TEXTAREA",
    "URL",
    "NUMBER",
    "SELECT",
    "MULTI_SELECT",
    "TOGGLE",
    "DATE",
    "FILE",
    "IMAGE",            // 이미지 업로드 (여러 장 가능)
    "ADDRESS",          // 카카오 주소 검색 (우편번호 + 도로명/지번)
    "MISSION_OPTIONS",  // 체험단 미션 옵션 (고정 카탈로그 8종, 아이콘 체크박스)
    "TAGS",             // 다중 텍스트 입력 — 엔터로 항목 추가, 칩 표시
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

/**
 * 조건부 노출 규칙 — condition_json 에 JSON으로 저장
 *   { field: "type", op: "eq", value: "VISIT" }
 *   { field: "channel", op: "in", value: ["naver_blog", "shorts"] }
 *
 * op: "eq" | "ne" | "in" | "nin" | "truthy" | "falsy"
 * - eq/ne: 단일 값 비교
 * - in/nin: 배열에 포함 여부
 * - truthy/falsy: 값 존재 여부 (value 무시)
 */
export type FieldCondition = {
    field: string;
    op: "eq" | "ne" | "in" | "nin" | "truthy" | "falsy";
    value?: string | string[];
};

// ─── 동적 필드 그룹 ───
export const productFieldGroups = sqliteTable("product_field_groups", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull(),
    code: text("code").notNull(),                    // 'basic' | 'schedule_quantity' | 'custom_xxx'
    name: text("name").notNull(),
    description: text("description"),
    isSystem: integer("is_system").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_pfg_product_code").on(table.productId, table.code),
    index("idx_pfg_product_order").on(table.productId, table.sortOrder),
]);

// 시스템 그룹 코드
export const SYSTEM_GROUP_CODES = ["basic", "schedule_quantity"] as const;
export const SCHEDULE_QUANTITY_GROUP_CODE = "schedule_quantity";

export const productFields = sqliteTable("product_fields", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull(),
    groupId: integer("group_id"),
    fieldKey: text("field_key").notNull(),
    fieldType: text("field_type").notNull(),
    label: text("label").notNull(),
    placeholder: text("placeholder"),
    helpText: text("help_text"),
    isRequired: integer("is_required").notNull().default(1),
    defaultValue: text("default_value"),
    optionsJson: text("options_json"),
    validationJson: text("validation_json"),
    conditionJson: text("condition_json"),    // 조건부 노출 규칙 (FieldCondition JSON)
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_pf_product_key").on(table.productId, table.fieldKey),
    index("idx_pf_product_order").on(table.productId, table.sortOrder),
]);

// ─── 총판별 판매 상품 ───

export const distributorProducts = sqliteTable("distributor_products", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    distributorId: integer("distributor_id").notNull(),
    productId: integer("product_id").notNull(),
    salePrice: real("sale_price").notNull(),        // 본사 → 총판 매입가
    retailPrice: real("retail_price"),               // 총판 → 클라이언트 판매가
    isVisible: integer("is_visible").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_dp_dist_prod").on(table.distributorId, table.productId),
    index("idx_dp_distributor").on(table.distributorId),
    index("idx_dp_product").on(table.productId),
]);

// ─── 클라이언트별 상품 단가 오버라이드 ───

export const clientProductPrices = sqliteTable("client_product_prices", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    clientId: integer("client_id").notNull(),
    productId: integer("product_id").notNull(),
    customPrice: real("custom_price").notNull(),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    uniqueIndex("idx_cpp_client_prod").on(table.clientId, table.productId),
    index("idx_cpp_client").on(table.clientId),
]);
