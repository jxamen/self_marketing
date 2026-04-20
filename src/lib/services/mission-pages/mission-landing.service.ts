import { eq, and } from "drizzle-orm";
import { missionPages, missionPageThemes, missionPageTemplates } from "@/lib/db/schema/mission-pages";
import { mediaSources } from "@/lib/db/schema/media";
import { orderMediaAllocations, orders, mediaParticipations } from "@/lib/db/schema/orders";
import type { Database } from "@/lib/db";
import type { VerificationConfig } from "@/lib/validators/mission-page.validator";
import { verifySubmission, type VerifyInput, type VerifyResult } from "@/lib/utils/mission-verification";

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
        verification: VerificationConfig | null;
    };
    allocation: {
        id: number;
        remainingQuantity: number;
    } | null;
};

/**
 * 참여자 랜딩 페이지용 읽기/제출 서비스.
 * - resolveContext: /m/[code]/[pageId] 진입 시 미디어 + 미션 페이지 + allocation 해석
 * - submit: 검증 + 참여 기록. 성공 시 participation row append.
 */
export class MissionLandingService {
    constructor(private db: Database) {}

    async resolveContext(
        mediaCode: string,
        pageId: number,
        allocationId: number | null,
        testMode: boolean = false,
    ): Promise<LandingContext> {
        // 테스트 모드: 매체/할당 검증 우회. 실제 데이터 변경은 submit 단계에서 추가 차단.
        const media = testMode
            ? { id: 0, code: "__test__", name: "테스트", status: "active" }
            : await this.db.select({
                id: mediaSources.id, code: mediaSources.code, name: mediaSources.name, status: mediaSources.status,
            }).from(mediaSources).where(eq(mediaSources.code, mediaCode)).get();
        if (!media) throw new MissionLandingError("MEDIA_NOT_FOUND", "매체를 찾을 수 없습니다");
        if (!testMode && media.status !== "active") throw new MissionLandingError("MEDIA_INACTIVE", "비활성 매체입니다");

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

        let verification: VerificationConfig | null = null;
        try { verification = page.verificationConfigJson ? JSON.parse(page.verificationConfigJson) as VerificationConfig : null; } catch { verification = null; }

        // allocation 선택적 검증: 주어졌다면 해당 매체 소속 + 활성 + 잔여 확인
        let allocationCtx: LandingContext["allocation"] = null;
        if (testMode) {
            // 테스트 모드에서는 allocation 검증 생략 (가상 값)
            allocationCtx = { id: 0, remainingQuantity: 999 };
        } else if (allocationId) {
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
                verification,
            },
            allocation: allocationCtx,
        };
    }

    /**
     * 참여자 제출 처리.
     * 1) 컨텍스트 재검증 (allocation 필수)
     * 2) verification_config 기반 자동 검증
     * 3) 통과 시 mediaParticipations append + allocation.consumed++
     * 4) image_match 는 pending 상태로 저장 (Phase 3 에서 이미지 서버가 후처리)
     */
    async submit(params: {
        mediaCode: string;
        pageId: number;
        allocationId: number;
        externalUserKey: string | null;
        externalTransactionId: string | null;
        ipAddress: string | null;
        input: VerifyInput;
        testMode?: boolean;
    }): Promise<VerifyResult & { participationId?: number; testMode?: boolean }> {
        const ctx = await this.resolveContext(params.mediaCode, params.pageId, params.allocationId, params.testMode ?? false);
        if (!ctx.allocation) throw new MissionLandingError("ALLOCATION_REQUIRED", "allocation 파라미터가 필요합니다");

        // 테스트 모드: 검증만 실행하고 participation 은 기록하지 않음
        if (params.testMode) {
            const verifyResult = verifySubmission(ctx.page.verification, params.input);
            return { ...verifyResult, testMode: true };
        }

        const verifyResult = verifySubmission(ctx.page.verification, params.input);
        if (!verifyResult.ok) return verifyResult;

        // 중복 거래 차단 (externalTransactionId 가 있을 때만)
        if (params.externalTransactionId) {
            const dupe = await this.db.select({ id: mediaParticipations.id })
                .from(mediaParticipations)
                .where(and(
                    eq(mediaParticipations.mediaId, ctx.media.id),
                    eq(mediaParticipations.externalTransactionId, params.externalTransactionId),
                )!)
                .get();
            if (dupe) {
                return { ok: false, reason: "이미 처리된 거래입니다" };
            }
        }

        // unit_cost 조회 — allocation 기준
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
            rawPayload: JSON.stringify({ pageId: ctx.page.id, input: { hasAnswer: !!params.input.answer, hasImage: !!params.input.imageUploaded } }),
            createdAt: now,
        }).returning();

        // confirmed 인 경우만 allocation consumed 증가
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
