import { z } from "zod";
import { CLIENT_TYPES, CHARGE_REQUEST_STATUSES, LEDGER_TYPES } from "@/lib/db/schema/charge";

// ─── 충전 요청 생성 (Client/DS) ───

export const createChargeRequestSchema = z.object({
    supplyAmount: z.number().int().positive("공급가액은 양수여야 합니다"),
    memo: z.string().max(500).optional(),
});

// ─── 충전 요청 목록 조회 ───

export const chargeListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(CHARGE_REQUEST_STATUSES).optional(),
    clientId: z.string().optional(),
    clientType: z.enum(CLIENT_TYPES).optional(),
    search: z.string().max(100).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    unpaid: z.coerce.number().optional(),
    noInvoice: z.coerce.number().optional(),
});

// ─── 3-Check 처리 ───

export const paymentConfirmSchema = z.object({
    confirmed: z.literal(true),
    memo: z.string().max(500).optional(),
});

export const invoiceIssueSchema = z.object({
    invoiceId: z.string().min(1, "세금계산서 ID가 필요합니다"),
    memo: z.string().max(500).optional(),
});

export const approveChargeSchema = z.object({
    approved: z.literal(true),
    memo: z.string().max(500).optional(),
});

export const cancelChargeSchema = z.object({
    reason: z.string().min(1, "취소 사유가 필요합니다").max(500),
});

// ─── 수동 잔액 조정 (HQ) ───

export const creditAdjustSchema = z.object({
    clientId: z.string().min(1),
    clientType: z.enum(CLIENT_TYPES),
    amount: z.number().int().refine((v) => v !== 0, "조정 금액은 0이 아니어야 합니다"),
    description: z.string().min(1, "조정 사유가 필요합니다").max(500),
});

// ─── 크레딧 원장 조회 ───

export const ledgerQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    type: z.enum(LEDGER_TYPES).optional(),
    search: z.string().max(100).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

// ─── 잔액 목록 조회 (HQ) ───

export const balanceListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    clientType: z.enum(CLIENT_TYPES).optional(),
    search: z.string().max(100).optional(),
});

// ─── 세금계산서 생성 ───

export const createTaxInvoiceSchema = z.object({
    chargeRequestId: z.string().optional(),
    clientId: z.string().min(1),
    clientType: z.enum(CLIENT_TYPES),
    invoiceNumber: z.string().min(1).max(50),
    supplyAmount: z.number().int().positive(),
    vatAmount: z.number().int().min(0),
    totalAmount: z.number().int().positive(),
    issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD 형식이어야 합니다"),
    issuerInfo: z.string().min(1),   // JSON string
    receiverInfo: z.string().min(1), // JSON string
    ntsConfirmation: z.string().max(100).optional(),
});

export const taxInvoiceListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    clientId: z.string().optional(),
    status: z.enum(["issued", "canceled", "modified"] as const).optional(),
});
