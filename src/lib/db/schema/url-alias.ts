import { sqliteTable, integer, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * 총판별 URL 별칭
 *
 * 예: 스타마케팅 총판이 /products 경로를 /shop 으로 노출하고 싶을 때
 *   distributorId=1, section="client", canonical="products", alias="shop"
 *
 * 요청: GET /shop         → 내부 rewrite → /client/products
 * 링크: href="/client/products" → 렌더 시 /shop 으로 치환
 *
 * 주의:
 *   - canonical/alias 모두 소문자 영숫자/하이픈만 허용
 *   - section별 (alias)이 유일해야 함 (같은 총판 내 "/shop" 두 개 금지)
 *   - canonical도 하나의 alias에만 매핑되어야 함 (1:1)
 */

export const URL_ALIAS_SECTIONS = ["client", "distributor"] as const;
export type UrlAliasSection = (typeof URL_ALIAS_SECTIONS)[number];

export const distributorUrlAliases = sqliteTable("distributor_url_aliases", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    distributorId: integer("distributor_id").notNull(),
    section: text("section").notNull(),   // "client" | "distributor"
    canonical: text("canonical").notNull(),  // 내부 정규 세그먼트 (예: "products")
    alias: text("alias").notNull(),          // 사용자 노출 세그먼트 (예: "shop")
    isActive: integer("is_active").notNull().default(1),
    createdBy: integer("created_by"),
    updatedBy: integer("updated_by"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [
    // 같은 총판·섹션 내에서 canonical은 유일 (1:1 매핑)
    uniqueIndex("idx_url_alias_canonical").on(t.distributorId, t.section, t.canonical),
    // 같은 총판·섹션 내에서 alias도 유일
    uniqueIndex("idx_url_alias_alias").on(t.distributorId, t.section, t.alias),
    index("idx_url_alias_distributor").on(t.distributorId),
]);

export type DistributorUrlAlias = typeof distributorUrlAliases.$inferSelect;
export type NewDistributorUrlAlias = typeof distributorUrlAliases.$inferInsert;
