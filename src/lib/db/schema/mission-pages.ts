import { sqliteTable, integer, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * 미션 페이지 빌더 — 콘텐츠(슬롯) / 구조(템플릿) / 디자인(테마) 3층 분리 구조
 *
 * 설계 의도:
 * - 기획서 4.11 / 8B의 "블록 조합형 빌더"는 Phase 2+ 의 고급(CUSTOM) 모드로 보류.
 * - 초기 운영(Phase 1+)은 **슬롯 기반 템플릿**으로 시작 → 관리자는 슬롯 값만 입력.
 * - 테마(themeCode)만 변경해도 동일 슬롯 데이터가 다른 디자인으로 렌더링됨 (블록 교체 불필요).
 * - 두 가지 미션 타입을 기본 제공:
 *   1) QUIZ          — 퀴즈 정답 제출
 *   2) CAPTURE_VERIFY — 캡쳐 업로드 + 이미지 인증
 */

export const MISSION_TYPES = ["QUIZ", "CAPTURE_VERIFY"] as const;
export type MissionType = (typeof MISSION_TYPES)[number];

/**
 * 참여자 입력 검증 타입.
 *  - exact_text: 정답 문자열 매칭 (대소문자·공백 옵션). config: { answers: string[], caseInsensitive?: boolean, trim?: boolean }
 *  - image_match: 업로드 이미지와 참조 이미지 유사도 비교 (Phase 3 이미지 서버 연동 전까지는 수동 검수). config: { referenceImageUrl?: string, threshold?: number }
 *  - url_pattern: 입력 URL 의 정규식 매칭. config: { regex: string, flags?: string }
 */
export const VERIFICATION_TYPES = ["exact_text", "image_match", "url_pattern"] as const;
export type VerificationType = (typeof VERIFICATION_TYPES)[number];

/** 미션 타입 × 템플릿 정의 (슬롯 스키마 보유) */
export const missionPageTemplates = sqliteTable("mission_page_templates", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull(),
    missionType: text("mission_type").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    // 슬롯 스키마(JSON): [{ key, label, type, required, placeholder, helpText, options? }]
    slotSchemaJson: text("slot_schema_json").notNull(),
    // 지원 테마 코드 목록(JSON array) — 비우면 전체 테마 허용
    supportedThemesJson: text("supported_themes_json"),
    isSystem: integer("is_system").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    uqCode: uniqueIndex("uq_mission_templates_code").on(t.code),
    idxType: index("idx_mission_templates_type").on(t.missionType, t.isActive),
}));

/** 디자인 테마 (렌더러 variant) — 블록 교체 없이 디자인만 스왑 */
export const missionPageThemes = sqliteTable("mission_page_themes", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    // 지원 미션 타입(JSON array) — ["QUIZ","CAPTURE_VERIFY"] 또는 부분집합
    supportedMissionTypesJson: text("supported_mission_types_json").notNull(),
    // CSS Variables / 옵션 값 (JSON) — primary, radius, spacing, layoutVariant 등
    configJson: text("config_json"),
    thumbnailUrl: text("thumbnail_url"),
    isSystem: integer("is_system").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    uqCode: uniqueIndex("uq_mission_themes_code").on(t.code),
}));

/**
 * 미션 페이지 — 상품(선택) 기준으로 생성. 템플릿 + 테마 + 슬롯 값.
 * productId 가 NULL 이면 "샘플/프리셋"으로 관리자가 만든 프리뷰 페이지.
 */
export const missionPages = sqliteTable("mission_pages", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id"),
    templateCode: text("template_code").notNull(),
    themeCode: text("theme_code").notNull(),
    missionType: text("mission_type").notNull(),
    title: text("title").notNull(),
    // 슬롯 값(JSON): { brandName: "...", keyword: "...", stepImages: [...] }
    slotsJson: text("slots_json").notNull().default("{}"),
    // 테마 오버라이드(JSON) — 이 페이지에서만 특정 테마 옵션 변경
    themeOverrideJson: text("theme_override_json"),
    // 미션 시작 방식 가중치 + fallback URL 오버라이드 (JSON)
    // [{methodCode, weight, fallbackUrl?}]
    startMethodRatios: text("start_method_ratios"),
    // 참여자 입력 검증 — 타입 + 타입별 config (JSON)
    verificationType: text("verification_type"),
    verificationConfigJson: text("verification_config_json"),
    status: text("status").notNull().default("draft"),
    currentVersion: integer("current_version").notNull().default(0),
    publishedAt: text("published_at"),
    createdBy: integer("created_by"),
    updatedBy: integer("updated_by"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    idxProduct: index("idx_mission_pages_product").on(t.productId),
    idxTemplate: index("idx_mission_pages_template").on(t.templateCode),
    idxStatus: index("idx_mission_pages_status").on(t.status),
}));

/** 발행 스냅샷 (롤백용) */
export const missionPageVersions = sqliteTable("mission_page_versions", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pageId: integer("page_id").notNull(),
    versionNo: integer("version_no").notNull(),
    templateCode: text("template_code").notNull(),
    themeCode: text("theme_code").notNull(),
    missionType: text("mission_type").notNull(),
    title: text("title").notNull(),
    slotsJson: text("slots_json").notNull(),
    themeOverrideJson: text("theme_override_json"),
    publishedBy: integer("published_by"),
    publishedAt: text("published_at").notNull().default(sql`(datetime('now'))`),
}, (t) => ({
    uqPageVersion: uniqueIndex("uq_mission_page_versions").on(t.pageId, t.versionNo),
    idxPage: index("idx_mission_page_versions_page").on(t.pageId),
}));
