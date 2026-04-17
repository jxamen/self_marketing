import { eq, and, desc, count } from "drizzle-orm";
import { taxInvoices } from "@/lib/db/schema/charge";
import type { Database } from "@/lib/db";
import type { CreateTaxInvoiceInput, TaxInvoiceListQuery } from "./charge.types";
import { ChargeError } from "./charge.service";
import { generateUlid } from "@/lib/utils/ulid";

/**
 * 세금계산서 CRUD. 충전 승인 후 별도로 발행되는 문서로, ChargeService 의
 * 3-check 플로우와는 독립된 append-friendly 도메인.
 */
export class TaxInvoiceService {
    constructor(private db: Database) {}

    async createTaxInvoice(input: CreateTaxInvoiceInput, createdBy: string) {
        const now = new Date().toISOString();
        const id = generateUlid();

        const [invoice] = await this.db
            .insert(taxInvoices)
            .values({
                id,
                chargeRequestId: input.chargeRequestId ?? null,
                clientId: input.clientId,
                clientType: input.clientType,
                invoiceNumber: input.invoiceNumber,
                supplyAmount: input.supplyAmount,
                vatAmount: input.vatAmount,
                totalAmount: input.totalAmount,
                issueDate: input.issueDate,
                issuerInfo: input.issuerInfo,
                receiverInfo: input.receiverInfo,
                status: "issued",
                ntsConfirmation: input.ntsConfirmation ?? null,
                createdBy,
                createdAt: now,
                updatedAt: now,
            })
            .returning();

        return invoice;
    }

    async listTaxInvoices(query: TaxInvoiceListQuery) {
        const { page, perPage, clientId, status } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (clientId) conditions.push(eq(taxInvoices.clientId, clientId));
        if (status) conditions.push(eq(taxInvoices.status, status));

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        const [rows, totalResult] = await Promise.all([
            this.db
                .select()
                .from(taxInvoices)
                .where(where)
                .orderBy(desc(taxInvoices.createdAt))
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(taxInvoices)
                .where(where)
                .get(),
        ]);

        return {
            data: rows,
            total: totalResult?.cnt ?? 0,
            page,
            perPage,
        };
    }

    async getTaxInvoice(id: string) {
        return this.db
            .select()
            .from(taxInvoices)
            .where(eq(taxInvoices.id, id))
            .get();
    }

    async cancelTaxInvoice(id: string) {
        const invoice = await this.getTaxInvoice(id);
        if (!invoice) {
            throw new ChargeError("NOT_FOUND", "세금계산서를 찾을 수 없습니다");
        }
        if (invoice.status === "canceled") {
            throw new ChargeError("ALREADY_CANCELED", "이미 취소된 세금계산서입니다");
        }

        const [updated] = await this.db
            .update(taxInvoices)
            .set({
                status: "canceled",
                updatedAt: new Date().toISOString(),
            })
            .where(eq(taxInvoices.id, id))
            .returning();

        return updated;
    }
}
