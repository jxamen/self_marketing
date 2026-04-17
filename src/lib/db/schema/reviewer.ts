import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * 리뷰어 프로필 — users 테이블의 확장 (role="reviewer" 전용)
 *
 * 민감 정보(실명, 주민번호, 계좌번호, 주소)는 AES-256-GCM 암호화 저장.
 * 배송 주소는 체험단 상품 발송에 사용.
 */
export const reviewerProfiles = sqliteTable("reviewer_profiles", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").notNull(),
    realNameEnc: text("real_name_enc"),                  // 실명
    residentIdHash: text("resident_id_hash"),            // 주민번호 해시 (중복가입 방지)
    bankName: text("bank_name"),
    bankAccountEnc: text("bank_account_enc"),            // 계좌번호
    bankHolderEnc: text("bank_holder_enc"),              // 예금주
    // 배송 주소 (암호화)
    zipcode: text("zipcode"),
    addressEnc: text("address_enc"),                     // 기본주소
    addressDetailEnc: text("address_detail_enc"),        // 상세주소
    recipientNameEnc: text("recipient_name_enc"),        // 수령인
    recipientPhoneEnc: text("recipient_phone_enc"),      // 수령 연락처
    // 채널 정보 (참여용)
    blogUrl: text("blog_url"),
    instagramId: text("instagram_id"),
    youtubeUrl: text("youtube_url"),
    tiktokId: text("tiktok_id"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [
    uniqueIndex("idx_reviewer_profile_user").on(t.userId),
]);

/**
 * 리뷰어 포인트 원장 (append-only)
 * 체험단 / 블로그 리뷰 / 가구매 리뷰 등 참여 보상을 모두 한 ledger에 기록
 */
export const REVIEWER_LEDGER_TYPES = [
    "CAMPAIGN_REWARD",     // 체험단 완료 보상
    "REVIEW_REWARD",       // 블로그/SNS 리뷰 완료 보상
    "PURCHASE_REVIEW",     // 가구매 리뷰 보상
    "WITHDRAW",            // 출금(환급)
    "ADJUSTMENT",          // 수동 조정
    "REVERSAL",            // 역분개
] as const;

export const reviewerPointsLedger = sqliteTable("reviewer_points_ledger", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reviewerId: integer("reviewer_id").notNull(),
    type: text("type").notNull(),                         // REVIEWER_LEDGER_TYPES
    amount: integer("amount").notNull(),                  // 양수 지급 / 음수 차감
    balanceAfter: integer("balance_after").notNull(),
    referenceType: text("reference_type"),                // "experience_application" | "review" 등
    referenceId: integer("reference_id"),
    description: text("description"),
    actorId: integer("actor_id"),                         // 조정 주체 (수동 조정)
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [
    index("idx_rv_ledger_reviewer").on(t.reviewerId),
    index("idx_rv_ledger_created").on(t.createdAt),
    index("idx_rv_ledger_ref").on(t.referenceType, t.referenceId),
]);

export type ReviewerProfile = typeof reviewerProfiles.$inferSelect;
export type NewReviewerProfile = typeof reviewerProfiles.$inferInsert;
export type ReviewerLedgerEntry = typeof reviewerPointsLedger.$inferSelect;
