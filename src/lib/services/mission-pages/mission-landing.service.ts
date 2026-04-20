import { eq, and } from "drizzle-orm";
import { missionPages, missionPageThemes, missionPageTemplates } from "@/lib/db/schema/mission-pages";
import { mediaSources } from "@/lib/db/schema/media";
import { orderMediaAllocations, orders, orderFieldValues, mediaParticipations } from "@/lib/db/schema/orders";
import type { Database } from "@/lib/db";
import { runVerification, type VerifyInput, type VerifyResult, type OrderVerificationData } from "./verification-rules";

export class MissionLandingError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "MissionLandingError";
    }
}

export type LandingContext = {
    media: { id: number; code: string; name: string; status: string };
    page: {
        id: number;
        missionType: "QUIZ" | "CAPTURE_VERIFY";
        title: string;
        themeCode: string;
        templateCode: string;
        slots: Record<string, unknown>;
        themeConfig: Record<string, unknown>;
        verificationRuleCode: string | null;
    };
    allocation: {
        id: number;
        remainingQuantity: number;
    } | null;
};

/**
 * order_field_values 를 구조화된 OrderVerificationData 로 변환.
 * 단일 필드 → fields, JSON 배열 문자열인 필드 → lists (파싱 시도, 실패 시 원본 fields 에만 저장).
 */
function buildOrderVerificationData(rows: { fieldKey: string; fieldValue: string }[]): OrderVerificationData {
    const fields: Record<string, string> = {};
    const lists: Record<string, string[]> = {};
    for (const r of rows) {
        fields[r.fieldKey] = r.fieldValue;
        const raw = r.fieldValue.trim();
        if (raw.startsWith("[")) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    lists[r.fieldKey] = parsed.map(String);
                }
            } catch { /* ignore */ }
        }
    }
    return { fields, lists };
}

export class MissionLandingService {
    constructor(private db: Database) {}

    async resolveContext(mediaCode: string, pageId: number, allocationId: number | null): Promise<LandingContext> {
        const media = await this.db.select({
            id: mediaSources.id, code: mediaSources.code, name: mediaSources.name, status: mediaSources.status,
        }).from(mediaSources).where(eq(mediaSources.code, mediaCode)).get();
        if (!media) throw new MissionLandingError("MEDIA_NOT_FOUND", "매체를 찾을 수 없습니다");
        if (media.status !== "active") throw new MissionLandingError("MEDIA_INACTIVE", "비활성 매체입니다");

        const page = await this.db.select().from(missionPages).where(eq(missionPages.id, pageId)).get();
        if (!page) throw new MissionLandingError("PAGE_NOT_FOUND", "미션 페이지를 찾을 수 없습니다");
        if (page.status === "archived") throw new MissionLandingError("PAGE_ARCHIVED", "종료된 미션입니다");

        const [template, theme] = await Promise.all([
            this.db.select().from(missionPageTemplates).where(eq(missionPageTemplates.code, page.templateCode)).get(),
            this.db.select().from(missionPageThemes).where(eq(missionPageThemes.code, page.themeCode)).get(),
        ]);
        if (!template) throw new MissionLandingError("TEMPLATE_NOT_FOUND", "템플릿 누락");

        let slots: Record<string, unknown> = {};
        try { slots = JSON.parse(page.slotsJson); } catch { /* ignore */ }

        let baseThemeConfig: Record<string, unknown> = {};
        try { baseThemeConfig = theme?.configJson ? JSON.parse(theme.configJson) : {}; } catch { /* ignore */ }
        let themeOverride: Record<string, unknown> = {};
        try { themeOverride = page.themeOverrideJson ? JSON.parse(page.themeOverrideJson) : {}; } catch { /* ignore */ }
        const themeConfig = { ...baseThemeConfig, ...themeOverride };

        // allocation 선택적 검증
        let allocationCtx: LandingContext["allocation"] = null;
        if (allocationId) {
            const alloc = await this.db.select({
                id: orderMediaAllocations.id,
                mediaId: orderMediaAllocations.mediaId,
                isActive: orderMediaAllocations.isActive,
                allocatedQuantity: orderMediaAllocations.allocatedQuantity,
                consumedQuantity: orderMediaAllocations.consumedQuantity,
                orderStatus: orders.status,
            })
                .from(orderMediaAllocations)
                .innerJoin(orders, eq(orderMediaAllocations.orderId, orders.id))
                .where(eq(orderMediaAllocations.id, allocationId))
                .get();
            if (!alloc) throw new MissionLandingError("ALLOCATION_NOT_FOUND", "할당 정보를 찾을 수 없습니다");
            if (alloc.mediaId !== media.id) throw new MissionLandingError("ALLOCATION_MEDIA_MISMATCH", "매체와 할당이 일치하지 않습니다");
            if (alloc.isActive !== 1 || alloc.orderStatus !== "running") {
                throw new MissionLandingError("ALLOCATION_INACTIVE", "참여가 불가한 할당입니다");
            }
            const remaining = alloc.allocatedQuantity - alloc.consumedQuantity;
            if (remaining <= 0) throw new MissionLandingError("ALLOCATION_EXHAUSTED", "잔여 수량이 없습니다");
            allocationCtx = { id: alloc.id, remainingQuantity: remaining };
        }

        return {
            media,
            page: {
                id: page.id,
                missionType: page.missionType as "QUIZ" | "CAPTURE_VERIFY",
                title: page.title,
                themeCode: page.themeCode,
                templateCode: page.templateCode,
                slots,
                themeConfig,
                verificationRuleCode: page.verificationRuleCode ?? null,
            },
            allocation: allocationCtx,
        };
    }

    /**
     * 참여자 제출 처리 — verification-rules 레지스트리로 디스패치.
     */
    async submit(params: {
        mediaCode: string;
        pageId: number;
        allocationId: number;
        externalUserKey: string | null;
        externalTransactionId: string | null;
        ipAddress: string | null;
        input: VerifyInput;
    }): Promise<VerifyResult & { participationId?: number }> {
        const ctx = await this.resolveContext(params.mediaCode, params.pageId, params.allocationId);
        if (!ctx.allocation) throw new MissionLandingError("ALLOCATION_REQUIRED", "allocation 파라미터가 필요합니다");

        // 주문 필드값 + 배열 필드 추출
        const fvRows = await this.db.select({
            fieldKey: orderFieldValues.fieldKey,
            fieldValue: orderFieldValues.fieldValue,
        })
            .from(orderFieldValues)
            .innerJoin(orderMediaAllocations, eq(orderFieldValues.orderId, orderMediaAllocations.orderId))
            .where(eq(orderMediaAllocations.id, ctx.allocation.id));
        const orderData = buildOrderVerificationData(fvRows);

        // 미션 페이지의 verification config 재조회 (ctx 에서 code 만 있으므로)
        const cfgRow = await this.db.select({
            configJson: missionPages.verificationConfigJson,
        }).from(missionPages).where(eq(missionPages.id, ctx.page.id)).get();

        const verifyResult = await runVerification(
            ctx.page.verificationRuleCode,
            cfgRow?.configJson ?? null,
            params.input,
            orderData,
        );
        if (!verifyResult.ok) return verifyResult;

        // 중복 거래 차단
        if (params.externalTransactionId) {
            const dupe = await this.db.select({ id: mediaParticipations.id })
                .from(mediaParticipations)
                .where(and(
                    eq(mediaParticipations.mediaId, ctx.media.id),
                    eq(mediaParticipations.externalTransactionId, params.externalTransactionId),
                )!)
                .get();
            if (dupe) return { ok: false, reason: "이미 처리된 거래입니다" };
        }

        const allocRow = await this.db.select({
            id: orderMediaAllocations.id,
            orderId: orderMediaAllocations.orderId,
            mediaId: orderMediaAllocations.mediaId,
            unitCost: orderMediaAllocations.unitCost,
            allocatedQuantity: orderMediaAllocations.allocatedQuantity,
            consumedQuantity: orderMediaAllocations.consumedQuantity,
            isActive: orderMediaAllocations.isActive,
        }).from(orderMediaAllocations).where(eq(orderMediaAllocations.id, ctx.allocation.id)).get();
        if (!allocRow) throw new MissionLandingError("ALLOCATION_NOT_FOUND", "할당 정보를 찾을 수 없습니다");

        const now = new Date().toISOString();
        const status = verifyResult.pending ? "pending" : "confirmed";

        const [participation] = await this.db.insert(mediaParticipations).values({
            allocationId: allocRow.id,
            orderId: allocRow.orderId,
            mediaId: allocRow.mediaId,
            externalUserKey: params.externalUserKey,
            externalTransactionId: params.externalTransactionId,
            unitCost: allocRow.unitCost,
            status,
            ipAddress: params.ipAddress,
            rawPayload: JSON.stringify({ pageId: ctx.page.id, rule: ctx.page.verificationRuleCode }),
            createdAt: now,
        }).returning();

        if (status === "confirmed") {
            const newConsumed = allocRow.consumedQuantity + 1;
            const exhausted = newConsumed >= allocRow.allocatedQuantity;
            await this.db.update(orderMediaAllocations).set({
                consumedQuantity: newConsumed,
                isActive: exhausted ? 0 : allocRow.isActive,
                updatedAt: now,
            }).where(eq(orderMediaAllocations.id, allocRow.id));
        }

        return { ok: true, pending: verifyResult.pending, participationId: participation.id };
    }
}
