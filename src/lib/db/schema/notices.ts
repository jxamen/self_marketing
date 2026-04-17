import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * 공지사항 / FAQ 스키마
 *  - audience = "distributor" : HQ → 총판 (distributorId NULL, 모든 총판에 노출)
 *  - audience = "client"      : 총판 → 클라이언트 (distributorId 필수)
 */

export const NOTICE_AUDIENCES = ["distributor", "client"] as const;
export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];

export const notices = sqliteTable("notices", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    audience: text("audience").notNull(),
    distributorId: integer("distributor_id"),
    title: text("title").notNull(),
    content: text("content").notNull(),
    isPinned: integer("is_pinned").notNull().default(0),
    isPublished: integer("is_published").notNull().default(1),
    publishedAt: text("published_at"),
    authorId: text("author_id"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    idxAudience: index("idx_notices_audience").on(t.audience, t.distributorId),
    idxPublished: index("idx_notices_published").on(t.isPublished, t.createdAt),
}));

export const faqs = sqliteTable("faqs", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    audience: text("audience").notNull(),
    distributorId: integer("distributor_id"),
    category: text("category"),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: integer("is_published").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    idxAudience: index("idx_faqs_audience").on(t.audience, t.distributorId),
    idxSort: index("idx_faqs_sort").on(t.sortOrder),
}));

export type Notice = typeof notices.$inferSelect;
export type NewNotice = typeof notices.$inferInsert;
export type Faq = typeof faqs.$inferSelect;
export type NewFaq = typeof faqs.$inferInsert;
