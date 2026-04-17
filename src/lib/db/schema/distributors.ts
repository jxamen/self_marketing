import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 총판 ───

export const distributors = sqliteTable("distributors", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    domain: text("domain").unique(),
    status: text("status", {
        enum: ["active", "suspended"],
    }).notNull().default("active"),
    contactName: text("contact_name"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    businessNumber: text("business_number"),
    bankName: text("bank_name"),
    bankAccount: text("bank_account"),
    bankHolder: text("bank_holder"),
    businessLicenseKey: text("business_license_key"), // R2 사업자등록증 이미지 키
    themeJson: text("theme_json"),             // CSS Variable 오버라이드 JSON
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_distributors_status").on(table.status),
    index("idx_distributors_domain").on(table.domain),
]);
