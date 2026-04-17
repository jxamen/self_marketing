import { eq, and, or, like, desc, count, lt, gte, lte, sql } from "drizzle-orm";
import {
    chargeRequests,
    chargeRequestLogs,
    taxInvoices,
} from "@/lib/db/schema/charge";
import { users } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import type {
    CreateChargeRequestInput,
    ChargeListQuery,
    CreateTaxInvoiceInput,
    TaxInvoiceListQuery,
} from "./charge.types";
import { CreditService } from "./credit.service";
import { generateUlid } from "@/lib/utils/ulid";

const VAT_RATE = 0.1;

export class ChargeService {
    private creditService: CreditService;

    constructor(private db: Database) {
        this.creditService = new CreditService(db);
    }

    // ─── 충전 요청 생성 ───

    async createChargeRequest(
        input: CreateChargeRequestInput,
        clientId: string,
        clientType: string,
        createdBy: string,
    ) {
        const now = new Date().toISOString();
        const id = generateUlid();
        const supplyAmount = input.supplyAmount;
        const vatAmount = Math.round(supplyAmount * VAT_RATE);
        const totalAmount = supplyAmount + vatAmount;

        const [chargeRequest] = await this.db
            .insert(chargeRequests)
            .values({
                id,
                clientId,
                clientType,
                supplyAmount,
                vatAmount,
                totalAmount,
                status: "pending",
                memo: input.memo ?? null,
                createdBy,
                createdAt: now,
                updatedAt: now,
            })
            .returning();

        await this.insertLog(id, "created", createdBy, null);

        return chargeRequest;
    }

    // ─── 목록 조회 ───

    async listChargeRequests(
        query: ChargeListQuery,
        scope?: { distributorId?: number },
    ) {
        const { page, perPage, status, clientId, clientType, search, dateFrom, dateTo, unpaid, noInvoice } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (status) conditions.push(eq(chargeRequests.status, status));
        if (clientId) conditions.push(eq(chargeRequests.clientId, clientId));
        if (clientType) conditions.push(eq(chargeRequests.clientType, clientType));
        if (scope?.distributorId) conditions.push(eq(users.distributorId, scope.distributorId));
        if (search) {
            conditions.push(
                or(
                    like(users.name, `%${search}%`),
                    like(chargeRequests.clientId, `%${search}%`),
                )!,
            );
        }
        if (dateFrom) conditions.push(gte(chargeRequests.createdAt, `${dateFrom}T00:00:00`));
        if (dateTo) conditions.push(lte(chargeRequests.createdAt, `${dateTo}T23:59:59`));
        if (unpaid) conditions.push(eq(chargeRequests.paymentConfirmed, 0));
        if (noInvoice) conditions.push(eq(chargeRequests.invoiceIssued, 0));

        const where = conditions.length > 0 ? and(...conditions) : undefined;
        const needsUserJoin = !!(search || scope?.distributorId);

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    id: chargeRequests.id,
                    clientId: chargeRequests.clientId,
                    clientType: chargeRequests.clientType,
                    clientName: users.name,
                    supplyAmount: chargeRequests.supplyAmount,
                    vatAmount: chargeRequests.vatAmount,
                    totalAmount: chargeRequests.totalAmount,
                    status: chargeRequests.status,
                    paymentConfirmed: chargeRequests.paymentConfirmed,
                    invoiceIssued: chargeRequests.invoiceIssued,
                    approved: chargeRequests.approved,
                    memo: chargeRequests.memo,
                    createdBy: chargeRequests.createdBy,
                    createdAt: chargeRequests.createdAt,
                })
                .from(chargeRequests)
                .leftJoin(users, eq(users.id, sql`CAST(${chargeRequests.clientId} AS INTEGER)`))
                .where(where)
                .orderBy(desc(chargeRequests.createdAt))
                .limit(perPage)
                .offset(offset),
            (() => {
                const q = this.db.select({ cnt: count() }).from(chargeRequests);
                if (needsUserJoin) q.leftJoin(users, eq(users.id, sql`CAST(${chargeRequests.clientId} AS INTEGER)`));
                return q.where(where).get();
            })(),
        ]);

        return {
            data: rows,
            total: totalResult?.cnt ?? 0,
            page,
            perPage,
        };
    }

    // ─── 상세 조회 ───

    async getChargeRequest(
        id: string,
        scope?: { distributorId?: number; clientId?: string; clientType?: string },
    ) {
        const conditions = [eq(chargeRequests.id, id)];
        if (scope?.distributorId) conditions.push(eq(users.distributorId, scope.distributorId));
        if (scope?.clientId) conditions.push(eq(chargeRequests.clientId, scope.clientId));
        if (scope?.clientType) conditions.push(eq(chargeRequests.clientType, scope.clientType));

        const request = await this.db
            .select({
                id: chargeRequests.id,
                clientId: chargeRequests.clientId,
                clientType: chargeRequests.clientType,
                clientName: users.name,
                supplyAmount: chargeRequests.supplyAmount,
                vatAmount: chargeRequests.vatAmount,
                totalAmount: chargeRequests.totalAmount,
                status: chargeRequests.status,
                paymentConfirmed: chargeRequests.paymentConfirmed,
                paymentConfirmedBy: chargeRequests.paymentConfirmedBy,
                paymentConfirmedAt: chargeRequests.paymentConfirmedAt,
                invoiceIssued: chargeRequests.invoiceIssued,
                invoiceIssuedBy: chargeRequests.invoiceIssuedBy,
                invoiceIssuedAt: chargeRequests.invoiceIssuedAt,
                invoiceId: chargeRequests.invoiceId,
                approved: chargeRequests.approved,
                approvedBy: chargeRequests.approvedBy,
                approvedAt: chargeRequests.approvedAt,
                memo: chargeRequests.memo,
                canceledAt: chargeRequests.canceledAt,
                canceledBy: chargeRequests.canceledBy,
                cancelReason: chargeRequests.cancelReason,
                createdBy: chargeRequests.createdBy,
                createdAt: chargeRequests.createdAt,
                updatedAt: chargeRequests.updatedAt,
            })
            .from(chargeRequests)
            .leftJoin(users, eq(users.id, sql`CAST(${chargeRequests.clientId} AS INTEGER)`))
            .where(and(...conditions))
            .get();

        if (!request) return null;

        const logs = await this.db
            .select()
            .from(chargeRequestLogs)
            .where(eq(chargeRequestLogs.chargeRequestId, id))
            .orderBy(desc(chargeRequestLogs.createdAt));

        return { ...request, logs };
    }

    // ─── 입금 확인 (3-check #1) ───

    async confirmPayment(id: string, performedBy: string) {
        const request = await this.getActiveRequest(id);

        if (request.paymentConfirmed) {
            throw new ChargeError("ALREADY_CONFIRMED", "이미 입금 확인된 건입니다");
        }

        const now = new Date().toISOString();
        const newStatus = this.resolveStatus(true, request.invoiceIssued === 1, request.approved === 1);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({
                paymentConfirmed: 1,
                paymentConfirmedBy: performedBy,
                paymentConfirmedAt: now,
                status: newStatus,
                updatedAt: now,
            })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "payment_confirmed", performedBy, null);

        return updated;
    }

    // ─── 계산서 발행 연결 (3-check #2) ───

    async issueInvoice(id: string, invoiceId: string, performedBy: string) {
        const request = await this.getActiveRequest(id);

        if (request.invoiceIssued) {
            throw new ChargeError("ALREADY_ISSUED", "이미 계산서 발행된 건입니다");
        }

        const now = new Date().toISOString();
        const newStatus = this.resolveStatus(request.paymentConfirmed === 1, true, request.approved === 1);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({
                invoiceIssued: 1,
                invoiceIssuedBy: performedBy,
                invoiceIssuedAt: now,
                invoiceId,
                status: newStatus,
                updatedAt: now,
            })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "invoice_issued", performedBy, JSON.stringify({ invoiceId }));

        return updated;
    }

    // ─── 최종 승인 (3-check #3) → 잔액 반영 트리거 ───

    async approve(id: string, performedBy: string) {
        const request = await this.getActiveRequest(id);

        if (request.approved) {
            throw new ChargeError("ALREADY_APPROVED", "이미 승인된 건입니다");
        }

        const now = new Date().toISOString();
        const newStatus = this.resolveStatus(request.paymentConfirmed === 1, request.invoiceIssued === 1, true);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({
                approved: 1,
                approvedBy: performedBy,
                approvedAt: now,
                status: newStatus,
                updatedAt: now,
            })
            .where(eq(chargeRequests.id, id))
            .returning();

        // 승인 시점에 잔액 반영 (supply_amount = VAT 제외 공급가액)
        await this.creditService.creditCharge(
            request.clientId,
            request.clientType,
            request.supplyAmount,
            id,
            performedBy,
        );

        await this.insertLog(id, "approved", performedBy, null);

        return updated;
    }

    // ─── 취소 ───

    async cancel(id: string, reason: string, performedBy: string) {
        const request = await this.db
            .select()
            .from(chargeRequests)
            .where(eq(chargeRequests.id, id))
            .get();

        if (!request) {
            throw new ChargeError("NOT_FOUND", "충전 요청을 찾을 수 없습니다");
        }

        if (request.status === "canceled" || request.status === "refunded") {
            throw new ChargeError("INVALID_STATUS", `이미 ${request.status} 상태입니다`);
        }

        const now = new Date().toISOString();

        // 이미 승인되어 잔액이 반영된 경우 → 환불 처리 후 refunded
        if (request.approved) {
            await this.creditService.refund(
                request.clientId,
                request.clientType,
                request.supplyAmount,
                id,
                performedBy,
            );

            const [updated] = await this.db
                .update(chargeRequests)
                .set({
                    status: "refunded",
                    canceledAt: now,
                    canceledBy: performedBy,
                    cancelReason: reason,
                    updatedAt: now,
                })
                .where(eq(chargeRequests.id, id))
                .returning();

            await this.insertLog(id, "refunded", performedBy, JSON.stringify({ reason }));
            return updated;
        }

        // 미승인 상태 → 단순 취소
        const [updated] = await this.db
            .update(chargeRequests)
            .set({
                status: "canceled",
                canceledAt: now,
                canceledBy: performedBy,
                cancelReason: reason,
                updatedAt: now,
            })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "canceled", performedBy, JSON.stringify({ reason }));
        return updated;
    }

    // ─── 체크 리셋 ───

    async resetPaymentConfirm(id: string, performedBy: string) {
        const request = await this.getActiveRequest(id);
        if (!request.paymentConfirmed) {
            throw new ChargeError("NOT_CONFIRMED", "입금 확인되지 않은 건입니다");
        }

        const now = new Date().toISOString();
        const newStatus = this.resolveStatus(false, request.invoiceIssued === 1, false);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({ paymentConfirmed: 0, paymentConfirmedBy: null, paymentConfirmedAt: null, status: newStatus, updatedAt: now })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "payment_confirm_reset", performedBy, null);
        return updated;
    }

    async resetInvoiceIssue(id: string, performedBy: string) {
        const request = await this.getActiveRequest(id);
        if (!request.invoiceIssued) {
            throw new ChargeError("NOT_ISSUED", "계산서 발행되지 않은 건입니다");
        }

        const now = new Date().toISOString();
        const newStatus = this.resolveStatus(request.paymentConfirmed === 1, false, false);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({ invoiceIssued: 0, invoiceIssuedBy: null, invoiceIssuedAt: null, invoiceId: null, status: newStatus, updatedAt: now })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "invoice_issue_reset", performedBy, null);
        return updated;
    }

    async resetApproval(id: string, performedBy: string) {
        // 승인 리셋은 이미 approved 상태에서도 가능해야 함
        const request = await this.db
            .select()
            .from(chargeRequests)
            .where(eq(chargeRequests.id, id))
            .get();

        if (!request) throw new ChargeError("NOT_FOUND", "충전 요청을 찾을 수 없습니다");
        if (request.status === "canceled" || request.status === "refunded") {
            throw new ChargeError("INVALID_STATUS", `${request.status} 상태에서는 처리할 수 없습니다`);
        }
        if (!request.approved) {
            throw new ChargeError("NOT_APPROVED", "승인되지 않은 건입니다");
        }

        const now = new Date().toISOString();

        // 승인 취소 시 잔액 환수
        await this.creditService.refund(
            request.clientId,
            request.clientType,
            request.supplyAmount,
            id,
            performedBy,
        );

        const newStatus = this.resolveStatus(request.paymentConfirmed === 1, request.invoiceIssued === 1, false);

        const [updated] = await this.db
            .update(chargeRequests)
            .set({ approved: 0, approvedBy: null, approvedAt: null, status: newStatus, updatedAt: now })
            .where(eq(chargeRequests.id, id))
            .returning();

        await this.insertLog(id, "approval_reset", performedBy, null);
        return updated;
    }

    // ─── 삭제 (미승인 + pending 상태만) ───

    async deleteChargeRequest(id: string, performedBy: string) {
        const request = await this.db
            .select()
            .from(chargeRequests)
            .where(eq(chargeRequests.id, id))
            .get();

        if (!request) throw new ChargeError("NOT_FOUND", "충전 요청을 찾을 수 없습니다");
        if (request.approved) {
            throw new ChargeError("CANNOT_DELETE", "승인된 건은 삭제할 수 없습니다. 취소를 이용하세요.");
        }

        // chargeRequestLogs 는 append-only (감사 증거) — orphan 으로 보존
        await this.insertLog(id, "deleted", performedBy, null);
        await this.db.delete(chargeRequests).where(eq(chargeRequests.id, id));

        return { id };
    }

    // ─── 미처리 건 조회 ───

    async listPending(query: { page: number; perPage: number }) {
        const { page, perPage } = query;
        const offset = (page - 1) * perPage;

        const where = eq(chargeRequests.status, "pending");

        const [rows, totalResult] = await Promise.all([
            this.db
                .select()
                .from(chargeRequests)
                .where(where)
                .orderBy(chargeRequests.createdAt)
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(chargeRequests)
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

    // ─── 에스컬레이션 대상 (3일+ 미처리) ───

    async listEscalated(query: { page: number; perPage: number }) {
        const { page, perPage } = query;
        const offset = (page - 1) * perPage;

        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

        const where = and(
            eq(chargeRequests.status, "pending"),
            lt(chargeRequests.createdAt, threeDaysAgo),
        );

        const [rows, totalResult] = await Promise.all([
            this.db
                .select()
                .from(chargeRequests)
                .where(where)
                .orderBy(chargeRequests.createdAt)
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(chargeRequests)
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

    // ─── 세금계산서 ───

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

    // ─── Private ───

    private async getActiveRequest(id: string) {
        const request = await this.db
            .select()
            .from(chargeRequests)
            .where(eq(chargeRequests.id, id))
            .get();

        if (!request) {
            throw new ChargeError("NOT_FOUND", "충전 요청을 찾을 수 없습니다");
        }

        if (request.status === "canceled" || request.status === "refunded") {
            throw new ChargeError("INVALID_STATUS", `${request.status} 상태에서는 처리할 수 없습니다`);
        }

        return request;
    }

    private resolveStatus(
        paymentConfirmed: boolean,
        invoiceIssued: boolean,
        approved: boolean,
    ): string {
        if (approved && paymentConfirmed && invoiceIssued) return "approved";
        if (approved || paymentConfirmed || invoiceIssued) return "processing";
        return "pending";
    }

    private async insertLog(
        chargeRequestId: string,
        action: string,
        performedBy: string,
        detail: string | null,
    ) {
        await this.db.insert(chargeRequestLogs).values({
            id: generateUlid(),
            chargeRequestId,
            action,
            performedBy,
            detail,
        });
    }
}

export class ChargeError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "ChargeError";
    }
}
