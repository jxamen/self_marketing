import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/db/schema/orders";

// ─── 주문 생성 ───

export const createOrderSchema = z.object({
    distributorId: z.number().int().positive(),
    clientId: z.string().min(1),
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1),
    unitPrice: z.number().positive(),
    track: z.enum(["standard", "reviewer"]).default("standard"),
    startDate: z.string().optional(),        // ISO date — 실행 시작일
    endDate: z.string().optional(),          // ISO date — 실행 종료일
    fieldValues: z.record(z.string(), z.string()).optional(),
});

// ─── 주문 목록 조회 ───

export const orderListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(500).default(20),
    status: z.enum(ORDER_STATUSES).optional(),
    distributorId: z.coerce.number().int().positive().optional(),
    clientId: z.string().optional(),
    productId: z.coerce.number().int().positive().optional(),
    productType: z.string().optional(),
    subTypeCode: z.string().optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    search: z.string().max(100).optional(),
});

// ─── 주문 수정 ───

export const updateOrderSchema = z.object({
    distributorId: z.number().int().positive().optional(),
    clientId: z.string().min(1).optional(),
    productId: z.number().int().positive().optional(),
    quantity: z.number().int().min(1).optional(),
    unitPrice: z.number().positive().optional(),
    track: z.enum(["standard", "reviewer"]).optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
    fieldValues: z.record(z.string(), z.string()).optional(),
});

// ─── 주문 취소 ───

export const cancelOrderSchema = z.object({
    reason: z.string().min(1).max(500),
});
