import { z } from "zod";
import { FIELD_TYPES } from "@/lib/db/schema/products";

// ─── 세부 유형 ───

export const createSubTypeSchema = z.object({
    productType: z.string().min(1).max(50),
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만"),
    name: z.string().min(1).max(50),
    description: z.string().max(200).optional(),
    sortOrder: z.number().int().min(0).default(0),
});

export const updateSubTypeSchema = z.object({
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만").optional(),
    name: z.string().min(1).max(50).optional(),
    description: z.string().max(200).nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.number().int().min(0).max(1).optional(),
});

// ─── 상품 ───

export const createProductSchema = z.object({
    productType: z.string().min(1).max(50),
    subTypeCode: z.string().max(50).optional(),
    title: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    baseCost: z.number().positive(),
    minPrice: z.number().positive(),
    minQuantity: z.number().int().min(1).default(10),
    maxQuantity: z.number().int().min(1).default(10000),
    minDays: z.number().int().min(1).default(1),
    quantityMode: z.enum(["daily", "total"]).default("daily"),
    minDailyQuantity: z.number().int().min(0).default(0),
    fieldRenderMode: z.enum(["inline", "step"]).default("inline"),
    defaultFulfillment: z.number().min(0).max(100).default(100),
    dailyCutoffHour: z.number().int().min(0).max(23).nullable().optional(),
    processWeekends: z.number().int().min(0).max(1).default(1),
    processHolidays: z.number().int().min(0).max(1).default(1),
    processingLagDays: z.number().int().min(0).max(30).default(0),
}).refine((d) => d.baseCost <= d.minPrice, {
    message: "원가(baseCost)는 최소 판매가(minPrice) 이하여야 합니다",
    path: ["baseCost"],
}).refine((d) => d.minQuantity <= d.maxQuantity, {
    message: "최소 주문수는 최대 주문수 이하여야 합니다",
    path: ["minQuantity"],
});

export const updateProductSchema = z.object({
    subTypeCode: z.string().max(50).nullable().optional(),
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).nullable().optional(),
    baseCost: z.number().positive().optional(),
    minPrice: z.number().positive().optional(),
    minQuantity: z.number().int().min(1).optional(),
    maxQuantity: z.number().int().min(1).optional(),
    minDays: z.number().int().min(1).optional(),
    quantityMode: z.enum(["daily", "total"]).optional(),
    minDailyQuantity: z.number().int().min(0).optional(),
    fieldRenderMode: z.enum(["inline", "step"]).optional(),
    defaultFulfillment: z.number().min(0).max(100).optional(),
    dailyCutoffHour: z.number().int().min(0).max(23).nullable().optional(),
    processWeekends: z.number().int().min(0).max(1).optional(),
    processHolidays: z.number().int().min(0).max(1).optional(),
    processingLagDays: z.number().int().min(0).max(30).optional(),
    startMethodRatios: z.array(z.object({
        methodCode: z.string().min(1),
        weight: z.number().int().min(1).max(100),
    })).nullable().optional(),
    isActive: z.number().int().min(0).max(1).optional(),
});

export const productListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(1000).default(20),
    productType: z.string().optional(),
    subTypeCode: z.string().optional(),
    isActive: z.coerce.number().int().min(0).max(1).optional(),
    search: z.string().max(100).optional(),
});

// ─── 상품 필드 ───

export const productFieldSchema = z.object({
    fieldKey: z.string().min(1).max(50),
    fieldType: z.enum(FIELD_TYPES),
    label: z.string().min(1).max(100),
    placeholder: z.string().max(200).optional(),
    helpText: z.string().max(500).optional(),
    isRequired: z.number().int().min(0).max(1).default(1),
    defaultValue: z.string().max(1000).optional(),
    optionsJson: z.string().max(5000).optional(),
    validationJson: z.string().max(1000).optional(),
    conditionJson: z.string().max(1000).nullable().optional(),
    groupId: z.number().int().positive().nullable().optional(),
    groupCode: z.string().max(50).optional(),     // groupId 대신 그룹 code로 지정 가능 (편의)
    sortOrder: z.number().int().min(0).default(0),
});

// ─── 동적 필드 그룹 ───

export const createFieldGroupSchema = z.object({
    code: z.string().min(1).max(50).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "영문/숫자/_/-만"),
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    sortOrder: z.number().int().min(0).default(0),
});

export const updateFieldGroupSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
});

export const reorderFieldGroupsSchema = z.object({
    order: z.array(z.number().int().positive()).min(1),  // group id 배열 (위에서 아래 순서)
});

export const updateProductFieldsSchema = z.object({
    fields: z.array(productFieldSchema).max(30),
});
