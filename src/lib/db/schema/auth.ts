import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 사용자 (모든 역할 공통) ───

export const users = sqliteTable("users", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", {
        enum: [
            "hq_admin",     // 본사 관리자
            "hq_ops",       // 본사 운영자
            "finance_ops",  // 재무 담당자
            "rv_ops",       // 리뷰어 매니저
            "ds_admin",     // 총판 관리자
            "client",       // 클라이언트(광고주)
            "end_user",     // 최종 참여자
            "media_user",   // 매체 사용자
            "reviewer",     // 리뷰어
        ],
    }).notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    status: text("status", {
        enum: ["pending_verification", "active", "suspended", "blocked"],
    }).notNull().default("pending_verification"),
    emailVerifiedAt: text("email_verified_at"),
    twoFactorSecret: text("two_factor_secret"),
    businessLicenseKey: text("business_license_key"), // R2 사업자 등록증 이미지 키
    businessNumber: text("business_number"),
    bankName: text("bank_name"),
    bankAccount: text("bank_account"),
    bankHolder: text("bank_holder"),
    distributorId: integer("distributor_id"),   // DS, CL 전용
    mediaId: integer("media_id"),              // 매체 사용자 전용
    permissionsJson: text("permissions_json"),   // 메뉴별 접근 권한 오버라이드
    lastLoginAt: text("last_login_at"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

// ─── 이메일 인증 토큰 ───

export const emailVerificationTokens = sqliteTable("email_verification_tokens", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").notNull().references(() => users.id),
    token: text("token").notNull().unique(),
    type: text("type", {
        enum: ["verify_email", "reset_password", "invite"],
    }).notNull().default("verify_email"),
    expiresAt: text("expires_at").notNull(),
    usedAt: text("used_at"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// ─── 이메일 발송 로그 ───

export const emailSendLogs = sqliteTable("email_send_logs", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => users.id),
    recipientEmail: text("recipient_email").notNull(),
    templateType: text("template_type", {
        enum: ["invitation", "verify_email", "reset_password"],
    }).notNull(),
    subject: text("subject").notNull(),
    ncpRequestId: text("ncp_request_id"),
    status: text("status", {
        enum: ["sent", "failed"],
    }).notNull(),
    errorMessage: text("error_message"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// ─── 리프레시 토큰 ───

export const refreshTokens = sqliteTable("refresh_tokens", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").notNull().references(() => users.id),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: text("expires_at").notNull(),
    revokedAt: text("revoked_at"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
