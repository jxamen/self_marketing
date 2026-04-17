import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";

export const missionEntryMethods = sqliteTable("mission_entry_methods", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    label: text("label").notNull(),
    description: text("description"),
    schemeTemplate: text("scheme_template"),
    fallbackUrlTemplate: text("fallback_url_template").notNull(),
    targetUrlTemplate: text("target_url_template"),
    defaultWeight: integer("default_weight").notNull().default(0),
    isSystem: integer("is_system").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default("CURRENT_TIMESTAMP"),
    updatedAt: text("updated_at").notNull().default("CURRENT_TIMESTAMP"),
});

export type MissionEntryMethod = typeof missionEntryMethods.$inferSelect;
export type NewMissionEntryMethod = typeof missionEntryMethods.$inferInsert;

export type StartMethodRatio = { methodCode: string; weight: number };
