import type { z } from "zod";
import type {
    createChargeRequestSchema,
    chargeListQuerySchema,
    creditAdjustSchema,
    ledgerQuerySchema,
    balanceListQuerySchema,
    createTaxInvoiceSchema,
    taxInvoiceListQuerySchema,
} from "@/lib/validators/charge.validator";

export type CreateChargeRequestInput = z.infer<typeof createChargeRequestSchema>;
export type ChargeListQuery = z.infer<typeof chargeListQuerySchema>;
export type CreditAdjustInput = z.infer<typeof creditAdjustSchema>;
export type LedgerQuery = z.infer<typeof ledgerQuerySchema>;
export type BalanceListQuery = z.infer<typeof balanceListQuerySchema>;
export type CreateTaxInvoiceInput = z.infer<typeof createTaxInvoiceSchema>;
export type TaxInvoiceListQuery = z.infer<typeof taxInvoiceListQuerySchema>;
