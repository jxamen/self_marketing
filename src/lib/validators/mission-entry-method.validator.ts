import { z } from "zod";

export const createEntryMethodSchema = z.object({
    code: z.string().min(1).max(64).regex(/^[a-z0-9][a-z0-9_]*$/, "code는 소문자/숫자/_만 허용"),
    label: z.string().min(1).max(100),
    description: z.string().max(500).nullish(),
    schemeTemplate: z.string().max(2000).nullish(),
    fallbackUrlTemplate: z.string().min(1).max(2000),
    targetUrlTemplate: z.string().max(2000).nullish(),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.number().int().min(0).max(1).optional(),
    defaultWeight: z.number().int().min(0).max(100).optional(),
});

export const updateEntryMethodSchema = z.object({
    code: z.string().min(1).max(64).regex(/^[a-z0-9][a-z0-9_]*$/, "code는 소문자/숫자/_만 허용").optional(),
    label: z.string().min(1).max(100).optional(),
    description: z.string().max(500).nullish(),
    schemeTemplate: z.string().max(2000).nullish(),
    fallbackUrlTemplate: z.string().min(1).max(2000).optional(),
    targetUrlTemplate: z.string().max(2000).nullish(),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.number().int().min(0).max(1).optional(),
    defaultWeight: z.number().int().min(0).max(100).optional(),
});

export type CreateEntryMethodInput = z.infer<typeof createEntryMethodSchema>;
export type UpdateEntryMethodInput = z.infer<typeof updateEntryMethodSchema>;

export const startMethodRatioSchema = z.object({
    methodCode: z.string().min(1),
    weight: z.number().int().min(1).max(100),
});

export const startMethodRatiosSchema = z.array(startMethodRatioSchema);
