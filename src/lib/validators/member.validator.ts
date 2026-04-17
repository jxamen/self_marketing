import { z } from "zod";

// ─── 역할 분류 ───

export const EXTERNAL_ROLES = [
    "ds_admin",
    "client",
    "end_user",
    "media_user",
    "reviewer",
] as const;

export const INTERNAL_ROLES = [
    "hq_admin",
    "hq_ops",
    "finance_ops",
    "rv_ops",
] as const;

const STATUSES = [
    "pending_verification",
    "active",
    "suspended",
    "blocked",
] as const;

// ─── 회원 (외부 사용자) ───

export const memberListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    role: z.enum(EXTERNAL_ROLES).optional(),
    status: z.enum(STATUSES).optional(),
    search: z.string().max(100).optional(),
    distributorId: z.coerce.number().int().positive().optional(),
});

export const createMemberSchema = z.object({
    email: z.string().email().max(255),
    name: z.string().min(1).max(100),
    role: z.enum(EXTERNAL_ROLES),
    distributorId: z.number().int().positive().optional(),
    mediaId: z.number().int().positive().optional(),
}).refine((d) => {
    if ((d.role === "ds_admin" || d.role === "client") && !d.distributorId) {
        return false;
    }
    return true;
}, {
    message: "총판 관리자 또는 클라이언트는 distributorId가 필수입니다",
    path: ["distributorId"],
}).refine((d) => {
    if (d.role === "media_user" && !d.mediaId) {
        return false;
    }
    return true;
}, {
    message: "매체 사용자는 mediaId가 필수입니다",
    path: ["mediaId"],
});

export const updateMemberSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    role: z.enum(EXTERNAL_ROLES).optional(),
    status: z.enum(STATUSES).optional(),
    distributorId: z.number().int().positive().nullable().optional(),
    mediaId: z.number().int().positive().nullable().optional(),
});

// ─── 직원 (내부 사용자) ───

export const staffListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    role: z.enum(INTERNAL_ROLES).optional(),
    status: z.enum(STATUSES).optional(),
    search: z.string().max(100).optional(),
});

export const createStaffSchema = z.object({
    email: z.string().email().max(255),
    name: z.string().min(1).max(100),
    role: z.enum(INTERNAL_ROLES),
});

export const updateStaffSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    role: z.enum(INTERNAL_ROLES).optional(),
    status: z.enum(STATUSES).optional(),
    permissionsJson: z.string().max(2000).nullable().optional(),
});
