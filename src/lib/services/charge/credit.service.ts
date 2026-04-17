import { eq, and, or, like, desc, count, sql, gte, lte } from "drizzle-orm";
import { clientCreditLedger, clientBalances } from "@/lib/db/schema/charge";
import { users } from "@/lib/db/schema/auth";
import { orders, orderFieldValues } from "@/lib/db/schema/orders";
import { products } from "@/lib/db/schema/products";
import type { Database } from "@/lib/db";
import type { CreditAdjustInput, LedgerQuery, BalanceListQuery } from "./charge.types";
import { generateUlid } from "@/lib/utils/ulid";

export class CreditService {
    constructor(private db: Database) {}

    // ─── 잔액 조회 ───

    async getBalance(clientId: string, clientType: string) {
        const balance = await this.db
            .select()
            .from(clientBalances)
            .where(
                and(
                    eq(clientBalances.clientId, clientId),
                    eq(clientBalances.clientType, clientType),
                ),
            )
            .get();

        return balance ?? {
            clientId,
            clientType,
            available: 0,
            totalCharged: 0,
            totalUsed: 0,
            totalRefunded: 0,
            updatedAt: new Date().toISOString(),
        };
    }

    async listBalances(query: BalanceListQuery & { distributorId?: number }) {
        const { page, perPage, clientType, search, distributorId } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (clientType) conditions.push(eq(clientBalances.clientType, clientType));
        if (distributorId) conditions.push(eq(users.distributorId, distributorId));
        if (search) {
            conditions.push(
                or(
                    like(users.name, `%${search}%`),
                    like(clientBalances.clientId, `%${search}%`),
                )!,
            );
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;
        const needsUserJoin = !!(search || distributorId);

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    clientId: clientBalances.clientId,
                    clientType: clientBalances.clientType,
                    clientName: users.name,
                    available: clientBalances.available,
                    totalCharged: clientBalances.totalCharged,
                    totalUsed: clientBalances.totalUsed,
                    totalRefunded: clientBalances.totalRefunded,
                    updatedAt: clientBalances.updatedAt,
                })
                .from(clientBalances)
                .leftJoin(users, eq(users.id, sql`CAST(${clientBalances.clientId} AS INTEGER)`))
                .where(where)
                .orderBy(desc(clientBalances.updatedAt))
                .limit(perPage)
                .offset(offset),
            (() => {
                const q = this.db.select({ cnt: count() }).from(clientBalances);
                if (needsUserJoin) q.leftJoin(users, eq(users.id, sql`CAST(${clientBalances.clientId} AS INTEGER)`));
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

    // ─── 전체 원장 조회 (HQ) ───

    async listAllLedger(query: LedgerQuery & { clientType?: string; search?: string; dateFrom?: string; dateTo?: string; distributorId?: number }) {
        const { page, perPage, type, clientType: ct, search, dateFrom, dateTo, distributorId } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (type) conditions.push(eq(clientCreditLedger.type, type));
        if (ct) conditions.push(eq(clientCreditLedger.clientType, ct));
        if (distributorId) conditions.push(eq(users.distributorId, distributorId));
        if (dateFrom) conditions.push(gte(clientCreditLedger.createdAt, dateFrom));
        if (dateTo) conditions.push(lte(clientCreditLedger.createdAt, dateTo + "T23:59:59"));
        if (search) {
            conditions.push(
                or(
                    like(users.name, `%${search}%`),
                    like(clientCreditLedger.clientId, `%${search}%`),
                )!,
            );
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;
        const needsUserJoin = !!(search || distributorId);

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    id: clientCreditLedger.id,
                    clientId: clientCreditLedger.clientId,
                    clientType: clientCreditLedger.clientType,
                    clientName: users.name,
                    type: clientCreditLedger.type,
                    amount: clientCreditLedger.amount,
                    balanceAfter: clientCreditLedger.balanceAfter,
                    referenceType: clientCreditLedger.referenceType,
                    referenceId: clientCreditLedger.referenceId,
                    description: clientCreditLedger.description,
                    createdBy: clientCreditLedger.createdBy,
                    createdAt: clientCreditLedger.createdAt,
                    productTitle: products.title,
                    orderUnitPrice: orders.unitPrice,
                    orderQuantity: orders.quantity,
                    keyword: orderFieldValues.fieldValue,
                })
                .from(clientCreditLedger)
                .leftJoin(users, eq(users.id, sql`CAST(${clientCreditLedger.clientId} AS INTEGER)`))
                .leftJoin(
                    orders,
                    and(
                        eq(clientCreditLedger.referenceType, "order"),
                        eq(orders.id, sql`CAST(${clientCreditLedger.referenceId} AS INTEGER)`),
                    ),
                )
                .leftJoin(products, eq(products.id, orders.productId))
                .leftJoin(orderFieldValues, and(eq(orderFieldValues.orderId, orders.id), eq(orderFieldValues.fieldKey, "keyword")))
                .where(where)
                .orderBy(desc(clientCreditLedger.createdAt))
                .limit(perPage)
                .offset(offset),
            (() => {
                const q = this.db.select({ cnt: count() }).from(clientCreditLedger);
                if (needsUserJoin) q.leftJoin(users, eq(users.id, sql`CAST(${clientCreditLedger.clientId} AS INTEGER)`));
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

    // ─── 클라이언트별 원장 조회 ───

    async getLedger(
        clientId: string,
        clientType: string,
        query: LedgerQuery,
        scope?: { distributorId?: number },
    ) {
        const { page, perPage, type, search, dateFrom, dateTo } = query;
        const offset = (page - 1) * perPage;

        // scope.distributorId 전달 시 defense-in-depth 검증
        if (scope?.distributorId) {
            const owner = await this.db
                .select({ distributorId: users.distributorId })
                .from(users)
                .where(eq(users.id, sql`CAST(${clientId} AS INTEGER)`))
                .get();
            if (!owner || owner.distributorId !== scope.distributorId) {
                return { data: [], total: 0, page, perPage };
            }
        }

        const conditions = [
            eq(clientCreditLedger.clientId, clientId),
            eq(clientCreditLedger.clientType, clientType),
        ];
        if (type) conditions.push(eq(clientCreditLedger.type, type));
        if (dateFrom) conditions.push(gte(clientCreditLedger.createdAt, dateFrom));
        if (dateTo) conditions.push(lte(clientCreditLedger.createdAt, dateTo + "T23:59:59"));
        if (search) {
            conditions.push(
                or(
                    like(products.title, `%${search}%`),
                    like(clientCreditLedger.description, `%${search}%`),
                    like(orderFieldValues.fieldValue, `%${search}%`),
                )!,
            );
        }

        const where = and(...conditions);

        const orderJoin = and(
            eq(clientCreditLedger.referenceType, "order"),
            eq(orders.id, sql`CAST(${clientCreditLedger.referenceId} AS INTEGER)`),
        );

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    id: clientCreditLedger.id,
                    clientId: clientCreditLedger.clientId,
                    clientType: clientCreditLedger.clientType,
                    type: clientCreditLedger.type,
                    amount: clientCreditLedger.amount,
                    balanceAfter: clientCreditLedger.balanceAfter,
                    referenceType: clientCreditLedger.referenceType,
                    referenceId: clientCreditLedger.referenceId,
                    description: clientCreditLedger.description,
                    createdBy: clientCreditLedger.createdBy,
                    createdAt: clientCreditLedger.createdAt,
                    productTitle: products.title,
                    orderUnitPrice: orders.unitPrice,
                    orderQuantity: orders.quantity,
                    keyword: orderFieldValues.fieldValue,
                })
                .from(clientCreditLedger)
                .leftJoin(orders, orderJoin)
                .leftJoin(products, eq(products.id, orders.productId))
                .leftJoin(
                    orderFieldValues,
                    and(
                        eq(orderFieldValues.orderId, orders.id),
                        eq(orderFieldValues.fieldKey, "keyword"),
                    ),
                )
                .where(where)
                .orderBy(desc(clientCreditLedger.createdAt))
                .limit(perPage)
                .offset(offset),
            (() => {
                const q = this.db.select({ cnt: count() }).from(clientCreditLedger);
                if (search) {
                    q.leftJoin(orders, orderJoin);
                    q.leftJoin(products, eq(products.id, orders.productId));
                    q.leftJoin(orderFieldValues, and(eq(orderFieldValues.orderId, orders.id), eq(orderFieldValues.fieldKey, "keyword")));
                }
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

    // ─── 크레딧 적립 (충전 승인 시) ───

    async creditCharge(
        clientId: string,
        clientType: string,
        amount: number,
        chargeRequestId: string,
        performedBy: string,
    ): Promise<void> {
        const now = new Date().toISOString();
        const balance = await this.getBalance(clientId, clientType);
        const newAvailable = balance.available + amount;

        await this.db.batch([
            this.db.insert(clientCreditLedger).values({
                id: generateUlid(),
                clientId,
                clientType,
                type: "CHARGE",
                amount,
                balanceAfter: newAvailable,
                referenceType: "charge_request",
                referenceId: chargeRequestId,
                description: `충전 승인: ${amount.toLocaleString()}원`,
                createdBy: performedBy,
                createdAt: now,
            }),
            this.db
                .insert(clientBalances)
                .values({
                    clientId,
                    clientType,
                    available: newAvailable,
                    totalCharged: balance.totalCharged + amount,
                    totalUsed: balance.totalUsed,
                    totalRefunded: balance.totalRefunded,
                    updatedAt: now,
                })
                .onConflictDoUpdate({
                    target: [clientBalances.clientId, clientBalances.clientType],
                    set: {
                        available: sql`${clientBalances.available} + ${amount}`,
                        totalCharged: sql`${clientBalances.totalCharged} + ${amount}`,
                        updatedAt: now,
                    },
                }),
        ]);
    }

    // ─── 주문 차감 ───

    async debitOrder(
        clientId: string,
        clientType: string,
        amount: number,
        orderId: string,
        performedBy: string,
    ): Promise<void> {
        const balance = await this.getBalance(clientId, clientType);

        if (balance.available < amount) {
            throw new CreditError("INSUFFICIENT_CREDIT", "크레딧이 부족합니다");
        }

        const now = new Date().toISOString();
        const newAvailable = balance.available - amount;

        await this.db.batch([
            this.db.insert(clientCreditLedger).values({
                id: generateUlid(),
                clientId,
                clientType,
                type: "ORDER_DEBIT",
                amount: -amount,
                balanceAfter: newAvailable,
                referenceType: "order",
                referenceId: orderId,
                description: `주문 차감: -${amount.toLocaleString()}원`,
                createdBy: performedBy,
                createdAt: now,
            }),
            this.db
                .update(clientBalances)
                .set({
                    available: sql`${clientBalances.available} - ${amount}`,
                    totalUsed: sql`${clientBalances.totalUsed} + ${amount}`,
                    updatedAt: now,
                })
                .where(
                    and(
                        eq(clientBalances.clientId, clientId),
                        eq(clientBalances.clientType, clientType),
                    ),
                ),
        ]);
    }

    // ─── 환불 ───

    async refund(
        clientId: string,
        clientType: string,
        amount: number,
        orderId: string,
        performedBy: string,
    ): Promise<void> {
        const balance = await this.getBalance(clientId, clientType);
        const now = new Date().toISOString();
        const newAvailable = balance.available + amount;

        await this.db.batch([
            this.db.insert(clientCreditLedger).values({
                id: generateUlid(),
                clientId,
                clientType,
                type: "REFUND",
                amount,
                balanceAfter: newAvailable,
                referenceType: "order",
                referenceId: orderId,
                description: `환불: +${amount.toLocaleString()}원`,
                createdBy: performedBy,
                createdAt: now,
            }),
            this.db
                .update(clientBalances)
                .set({
                    available: sql`${clientBalances.available} + ${amount}`,
                    totalRefunded: sql`${clientBalances.totalRefunded} + ${amount}`,
                    updatedAt: now,
                })
                .where(
                    and(
                        eq(clientBalances.clientId, clientId),
                        eq(clientBalances.clientType, clientType),
                    ),
                ),
        ]);
    }

    // ─── 수동 조정 (HQ) ───

    async adjust(input: CreditAdjustInput, performedBy: string): Promise<void> {
        const { clientId, clientType, amount, description } = input;
        const balance = await this.getBalance(clientId, clientType);
        const now = new Date().toISOString();
        const newAvailable = balance.available + amount;

        if (newAvailable < 0) {
            throw new CreditError("NEGATIVE_BALANCE", "조정 후 잔액이 음수가 됩니다");
        }

        await this.db.batch([
            this.db.insert(clientCreditLedger).values({
                id: generateUlid(),
                clientId,
                clientType,
                type: "ADJUSTMENT",
                amount,
                balanceAfter: newAvailable,
                description,
                createdBy: performedBy,
                createdAt: now,
            }),
            this.db
                .insert(clientBalances)
                .values({
                    clientId,
                    clientType,
                    available: newAvailable,
                    totalCharged: balance.totalCharged,
                    totalUsed: balance.totalUsed,
                    totalRefunded: balance.totalRefunded,
                    updatedAt: now,
                })
                .onConflictDoUpdate({
                    target: [clientBalances.clientId, clientBalances.clientType],
                    set: {
                        available: sql`${clientBalances.available} + ${amount}`,
                        updatedAt: now,
                    },
                }),
        ]);
    }
    // ─── 역분개 (원장 항목 취소) ───

    async reverseEntry(entryId: string, performedBy: string): Promise<void> {
        const entry = await this.db
            .select()
            .from(clientCreditLedger)
            .where(eq(clientCreditLedger.id, entryId))
            .get();

        if (!entry) {
            throw new CreditError("NOT_FOUND", "원장 항목을 찾을 수 없습니다");
        }

        // 이미 역분개된 항목 체크 (같은 referenceId + ADJUSTMENT)
        const existing = await this.db
            .select({ id: clientCreditLedger.id })
            .from(clientCreditLedger)
            .where(and(
                eq(clientCreditLedger.referenceType, "reversal"),
                eq(clientCreditLedger.referenceId, entryId),
            ))
            .get();

        if (existing) {
            throw new CreditError("ALREADY_REVERSED", "이미 역분개된 항목입니다");
        }

        const reversalAmount = -entry.amount;
        const balance = await this.getBalance(entry.clientId, entry.clientType);
        const newAvailable = balance.available + reversalAmount;

        if (newAvailable < 0) {
            throw new CreditError("NEGATIVE_BALANCE", "역분개 시 잔액이 음수가 됩니다");
        }

        const now = new Date().toISOString();

        await this.db.batch([
            this.db.insert(clientCreditLedger).values({
                id: generateUlid(),
                clientId: entry.clientId,
                clientType: entry.clientType,
                type: "ADJUSTMENT",
                amount: reversalAmount,
                balanceAfter: newAvailable,
                referenceType: "reversal",
                referenceId: entryId,
                description: `역분개: ${entry.description ?? entry.type}`,
                createdBy: performedBy,
                createdAt: now,
            }),
            this.db
                .insert(clientBalances)
                .values({
                    clientId: entry.clientId,
                    clientType: entry.clientType,
                    available: newAvailable,
                    totalCharged: balance.totalCharged,
                    totalUsed: balance.totalUsed,
                    totalRefunded: balance.totalRefunded,
                    updatedAt: now,
                })
                .onConflictDoUpdate({
                    target: [clientBalances.clientId, clientBalances.clientType],
                    set: {
                        available: sql`${clientBalances.available} + ${reversalAmount}`,
                        updatedAt: now,
                    },
                }),
        ]);
    }

    async reverseBatch(entryIds: string[], performedBy: string): Promise<{ success: number; failed: number }> {
        let success = 0;
        let failed = 0;
        for (const id of entryIds) {
            try {
                await this.reverseEntry(id, performedBy);
                success++;
            } catch {
                failed++;
            }
        }
        return { success, failed };
    }
}

export class CreditError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "CreditError";
    }
}
