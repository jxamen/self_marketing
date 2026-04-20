import { z } from "zod";

const MISSION_TYPES = ["QUIZ", "CAPTURE_VERIFY"] as const;
const STATUSES = ["draft", "published", "archived"] as const;

// ─── 참여자 입력 검증 설정 ───
// 상세 규칙별 config 스키마는 verification-rules/{code}.ts 에서 자체 관리.
// 여기서는 라우트 수준에서 "code + config(자유 JSON)" 만 검증.

export const verificationSchema = z.object({
    code: z.string().min(1).max(50),
    config: z.record(z.string(), z.unknown()).default({}),
}).nullable().optional();

export type VerificationInput = NonNullable<z.infer<typeof verificationSchema>>;

const startMethodRatioSchema = z.object({
    methodCode: z.string().min(1).max(100),
    weight: z.number().int().min(0).max(100),
    fallbackUrl: z.string().url().nullable().optional(),
});

export const startMethodRatiosSchema = z.array(startMethodRatioSchema)
    .nullable()
    .optional()
    .refine((v) => {
        if (!v || v.length === 0) return true;
        const sum = v.reduce((a, r) => a + r.weight, 0);
        return sum === 100;
    }, { message: "가중치 합계가 100 이어야 합니다" });

export const missionPageListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    missionType: z.enum(MISSION_TYPES).optional(),
    status: z.enum(STATUSES).optional(),
    productId: z.coerce.number().int().positive().optional(),
    search: z.string().max(100).optional(),
});

export const createMissionPageSchema = z.object({
    productId: z.number().int().positive().nullable().optional(),
    templateCode: z.string().min(1).max(50),
    themeCode: z.string().min(1).max(50),
    title: z.string().min(1).max(200),
    slots: z.record(z.string(), z.unknown()).default({}),
    themeOverride: z.record(z.string(), z.unknown()).nullable().optional(),
    startMethodRatios: startMethodRatiosSchema,
    verification: verificationSchema,
});

export const updateMissionPageSchema = z.object({
    productId: z.number().int().positive().nullable().optional(),
    themeCode: z.string().min(1).max(50).optional(),
    title: z.string().min(1).max(200).optional(),
    slots: z.record(z.string(), z.unknown()).optional(),
    themeOverride: z.record(z.string(), z.unknown()).nullable().optional(),
    startMethodRatios: startMethodRatiosSchema,
    verification: verificationSchema,
});

export const publishMissionPageSchema = z.object({
    publishedBy: z.number().int().positive().optional(),
});
