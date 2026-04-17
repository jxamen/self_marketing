import { z } from "zod";

export const ADAPTER_TYPES = ["PULL", "PUSH", "HYBRID"] as const;
export const MEDIA_STATUSES = ["inactive", "active", "suspended"] as const;
export const SORT_METHODS = ["sequential", "random", "place_sort", "least_participation"] as const;
export const OPERATION_MODES = ["self", "partner"] as const;
export const VALUE_SOURCES = ["static", "computed", "from_product_field"] as const;
export const PAYLOAD_FIELD_TYPES = [
    "TEXT", "TEXTAREA", "URL", "NUMBER", "DATE", "JSON",
    "SELECT", "MULTI_SELECT", "TOGGLE",
] as const;

export type AdapterType = typeof ADAPTER_TYPES[number];
export type MediaStatus = typeof MEDIA_STATUSES[number];
export type SortMethod = typeof SORT_METHODS[number];
export type OperationMode = typeof OPERATION_MODES[number];
export type ValueSource = typeof VALUE_SOURCES[number];
export type PayloadFieldType = typeof PAYLOAD_FIELD_TYPES[number];

// ─── 매체 목록 조회 ───

export const mediaListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(1000).default(20),
    status: z.enum(MEDIA_STATUSES).optional(),
    adapterType: z.enum(ADAPTER_TYPES).optional(),
    search: z.string().max(100).optional(),
});

// ─── 매체 생성 ───

export const createMediaSchema = z.object({
    name: z.string().min(1).max(100),
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만"),
    adapterType: z.enum(ADAPTER_TYPES),
    apiEndpoint: z.string().url().max(500).optional(),
    apiKey: z.string().max(500).optional(),
    apiSecret: z.string().max(500).optional(),
    webhookUrl: z.string().url().max(500).optional(),
    hmacSecret: z.string().max(500).optional(),
    offerwall: z.number().int().min(0).max(1).default(0),
    fetchInterval: z.number().int().min(10).default(300),
    fieldMappingJson: z.string().max(5000).optional(),
    configJson: z.string().max(5000).optional(),
    operationMode: z.enum(OPERATION_MODES).default("self"),
    allowedIps: z.string().max(2000).optional(),
    managerUserId: z.number().int().positive().nullable().optional(),
});

// ─── 매체 수정 ───

export const updateMediaSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만").optional(),
    adapterType: z.enum(ADAPTER_TYPES).optional(),
    apiEndpoint: z.string().url().max(500).nullable().optional(),
    apiKey: z.string().max(500).nullable().optional(),
    apiSecret: z.string().max(500).nullable().optional(),
    webhookUrl: z.string().url().max(500).nullable().optional(),
    hmacSecret: z.string().max(500).nullable().optional(),
    offerwall: z.number().int().min(0).max(1).optional(),
    fetchInterval: z.number().int().min(10).optional(),
    fieldMappingJson: z.string().max(5000).nullable().optional(),
    configJson: z.string().max(5000).nullable().optional(),
    operationMode: z.enum(OPERATION_MODES).optional(),
    allowedIps: z.string().max(2000).nullable().optional(),
    managerUserId: z.number().int().positive().nullable().optional(),
    status: z.enum(MEDIA_STATUSES).optional(),
});

// ─── 매체 순서 일괄 변경 ───

export const reorderMediaSchema = z.object({
    orderedIds: z.array(z.number().int().positive()).min(1).max(500),
});

// ─── 매체 × 세부유형 설정 ───

export const setMediaProductSettingSchema = z.object({
    subTypeCode: z.string().min(1).max(50),
    productTypeCode: z.string().min(1).max(50),
    apiEnabled: z.number().int().min(0).max(1).default(1),
    sortMethod: z.enum(SORT_METHODS).default("sequential"),
    dailyMaxParticipation: z.number().int().min(1).default(5),
    rejoinLimitDays: z.number().int().min(0).default(1),
    unitPrice: z.number().min(0).default(0),
});

export const setMediaProductSettingsSchema = z.object({
    settings: z.array(setMediaProductSettingSchema).max(100),
});

// ─── 매체 페이로드 필드 (포스트백 페이로드 빌더) ───

export const payloadFieldSchema = z.object({
    fieldKey: z.string().min(1).max(50).regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "영문/숫자/언더스코어만"),
    label: z.string().min(1).max(100),
    fieldType: z.enum(PAYLOAD_FIELD_TYPES),
    isRequired: z.number().int().min(0).max(1).default(0),
    valueSource: z.enum(VALUE_SOURCES).default("static"),
    staticValue: z.string().max(2000).nullable().optional(),
    computedKey: z.string().max(100).nullable().optional(),
    productFieldKey: z.string().max(100).nullable().optional(),
    transform: z.string().max(50).nullable().optional(),
    sortOrder: z.number().int().min(0).default(0),
});

export const replacePayloadFieldsSchema = z.object({
    productId: z.number().int().positive(),
    fields: z.array(payloadFieldSchema).max(50),
});

// 미션 리스트 필드 — payload 와 동일 구조 (label optional)
export const missionFieldSchema = payloadFieldSchema.extend({
    label: z.string().max(100).nullish(),
});

export const replaceMissionFieldsSchema = z.object({
    productId: z.number().int().positive().nullable(),
    fields: z.array(missionFieldSchema).max(50),
});

export const testPayloadDispatchSchema = z.object({
    productId: z.number().int().positive(),
    method: z.enum(["GET", "POST"]).default("POST"),
    overrideUrl: z.string().url().max(500).nullable().optional().refine((url) => {
        if (!url) return true;
        try {
            const { hostname } = new URL(url);
            const blocked = /^(localhost|127\.|0\.0\.0\.0|::1|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.)/i;
            return !blocked.test(hostname);
        } catch { return false; }
    }, { message: "내부 IP/로컬호스트는 허용되지 않습니다" }),
    context: z.record(z.string(), z.string()).default({}),
    fieldsOverride: z.array(payloadFieldSchema).max(50).optional(),
    dryRun: z.boolean().default(false),
});

// ─── 상품 × 매체 매핑 (weighted 분배) ───

export const productMediaMappingSchema = z.object({
    mediaId: z.number().int().positive(),
    weight: z.number().int().min(0).max(100),
    isActive: z.number().int().min(0).max(1).default(1),
});

export const replaceProductMediaMappingsSchema = z.object({
    mappings: z.array(productMediaMappingSchema).max(50),
}).refine(
    (d) => {
        const active = d.mappings.filter((m) => m.isActive === 1);
        if (active.length === 0) return true;
        const sum = active.reduce((s, m) => s + m.weight, 0);
        return sum === 100;
    },
    { message: "활성 매체의 가중치 합계는 100이어야 합니다" },
);
