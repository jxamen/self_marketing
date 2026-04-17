import { sqliteTable, text, integer, index, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 충전 요청 ───

export const CHARGE_REQUEST_STATUSES = [
    "pending",
    "processing",
    "approved",
    "canceled",
    "refunded",
] as const;

export type ChargeRequestStatus = (typeof CHARGE_REQUEST_STATUSES)[number];

export const CLIENT_TYPES = ["distributor", "client"] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

export const chargeRequests = sqliteTable("charge_requests", {
    id: text("id").primaryKey(),                    // ULID
    clientId: text("client_id").notNull(),
    clientType: text("client_type").notNull(),       // distributor | client

    supplyAmount: integer("supply_amount").notNull(), // VAT 제외 공급가액
    vatAmount: integer("vat_amount").notNull(),       // 부가세 (supply × 10%)
    totalAmount: integer("total_amount").notNull(),   // 공급가액 + 부가세

    status: text("status").notNull().default("pending"),

    // 3 independent checks
    paymentConfirmed: integer("payment_confirmed").notNull().default(0),
    paymentConfirmedBy: text("payment_confirmed_by"),
    paymentConfirmedAt: text("payment_confirmed_at"),

    invoiceIssued: integer("invoice_issued").notNull().default(0),
    invoiceIssuedBy: text("invoice_issued_by"),
    invoiceIssuedAt: text("invoice_issued_at"),
    invoiceId: text("invoice_id"),                   // FK to tax_invoices

    approved: integer("approved").notNull().default(0),
    approvedBy: text("approved_by"),
    approvedAt: text("approved_at"),

    memo: text("memo"),
    canceledAt: text("canceled_at"),
    canceledBy: text("canceled_by"),
    cancelReason: text("cancel_reason"),

    createdBy: text("created_by").notNull(),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_cr_client").on(table.clientId, table.clientType),
    index("idx_cr_status").on(table.status),
    index("idx_cr_created_at").on(table.createdAt),
]);

// ─── 충전 요청 로그 (append-only) ───

export const CHARGE_LOG_ACTIONS = [
    "created",
    "payment_confirmed",
    "invoice_issued",
    "approved",
    "canceled",
    "refunded",
] as const;

export type ChargeLogAction = (typeof CHARGE_LOG_ACTIONS)[number];

export const chargeRequestLogs = sqliteTable("charge_request_logs", {
    id: text("id").primaryKey(),                     // ULID
    chargeRequestId: text("charge_request_id").notNull(),
    action: text("action").notNull(),
    performedBy: text("performed_by").notNull(),
    detail: text("detail"),                          // JSON
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_crl_charge_request").on(table.chargeRequestId),
    index("idx_crl_action").on(table.action),
]);

// ─── 크레딧 원장 (append-only — UPDATE/DELETE 절대 금지) ───

export const LEDGER_TYPES = [
    "CHARGE",
    "ORDER_DEBIT",
    "REFUND",
    "ADJUSTMENT",
] as const;

export type LedgerType = (typeof LEDGER_TYPES)[number];

export const clientCreditLedger = sqliteTable("client_credit_ledger", {
    id: text("id").primaryKey(),                     // ULID
    clientId: text("client_id").notNull(),
    clientType: text("client_type").notNull(),        // distributor | client
    type: text("type").notNull(),                    // CHARGE | ORDER_DEBIT | REFUND | ADJUSTMENT
    amount: integer("amount").notNull(),              // positive: credit, negative: debit
    balanceAfter: integer("balance_after").notNull(), // running balance snapshot
    referenceType: text("reference_type"),            // charge_request | order
    referenceId: text("reference_id"),
    description: text("description"),
    createdBy: text("created_by"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_ccl_client").on(table.clientId, table.clientType),
    index("idx_ccl_type").on(table.type),
    index("idx_ccl_reference").on(table.referenceType, table.referenceId),
    index("idx_ccl_created_at").on(table.createdAt),
]);

// ─── 잔액 캐시 ───

export const clientBalances = sqliteTable("client_balances", {
    clientId: text("client_id").notNull(),
    clientType: text("client_type").notNull(),
    available: integer("available").notNull().default(0),
    totalCharged: integer("total_charged").notNull().default(0),
    totalUsed: integer("total_used").notNull().default(0),
    totalRefunded: integer("total_refunded").notNull().default(0),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    primaryKey({ columns: [table.clientId, table.clientType] }),
]);

// ─── 세금계산서 ───

export const TAX_INVOICE_STATUSES = ["issued", "canceled", "modified"] as const;
export type TaxInvoiceStatus = (typeof TAX_INVOICE_STATUSES)[number];

export const taxInvoices = sqliteTable("tax_invoices", {
    id: text("id").primaryKey(),                     // ULID
    chargeRequestId: text("charge_request_id"),
    clientId: text("client_id").notNull(),
    clientType: text("client_type").notNull(),
    invoiceNumber: text("invoice_number").notNull().unique(),
    supplyAmount: integer("supply_amount").notNull(),
    vatAmount: integer("vat_amount").notNull(),
    totalAmount: integer("total_amount").notNull(),
    issueDate: text("issue_date").notNull(),
    issuerInfo: text("issuer_info").notNull(),       // JSON
    receiverInfo: text("receiver_info").notNull(),   // JSON
    status: text("status").notNull().default("issued"),
    pdfKey: text("pdf_key"),                         // R2 key
    ntsConfirmation: text("nts_confirmation"),       // 국세청 승인번호
    createdBy: text("created_by").notNull(),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (table) => [
    index("idx_ti_charge_request").on(table.chargeRequestId),
    index("idx_ti_client").on(table.clientId, table.clientType),
    index("idx_ti_status").on(table.status),
]);
