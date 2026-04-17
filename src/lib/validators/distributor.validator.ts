import { z } from "zod";

// ─── 총판 목록 조회 ───

export const distributorListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(1000).default(20),
    status: z.enum(["active", "suspended"]).optional(),
    search: z.string().max(100).optional(),
});

// ─── 총판 생성 (+ ds_admin 계정 동시 생성) ───

export const createDistributorSchema = z.object({
    name: z.string().min(1).max(100),
    domain: z.string().max(255).optional(),
    adminEmail: z.string().email().max(255),
    adminName: z.string().min(1).max(100),
    contactName: z.string().max(100).optional(),
    contactEmail: z.string().email().max(255).optional(),
    contactPhone: z.string().max(20).optional(),
    businessNumber: z.string().max(20).optional(),
});

// ─── 총판 수정 ───

export const updateDistributorSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    domain: z.string().max(255).nullable().optional(),
    status: z.enum(["active", "suspended"]).optional(),
    contactName: z.string().max(100).nullable().optional(),
    contactEmail: z.string().email().max(255).nullable().optional(),
    contactPhone: z.string().max(20).nullable().optional(),
    businessNumber: z.string().max(20).nullable().optional(),
    themeJson: z.string().max(10000).nullable().optional(),
});

// ─── 총판 상품 단가 설정 ───

export const setDistributorProductSchema = z.object({
    productId: z.number().int().positive(),
    salePrice: z.number().positive(),
    isVisible: z.number().int().min(0).max(1).default(1),
});

export const setDistributorProductsSchema = z.object({
    products: z.array(setDistributorProductSchema).max(100),
});
