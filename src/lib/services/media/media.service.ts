import { eq, and, like, or, desc, count, asc, inArray, gte, lte, sql } from "drizzle-orm";
import { mediaSources, mediaProductSettings, mediaPayloadFields, mediaMissionFields, productMediaMappings } from "@/lib/db/schema/media";
import { products } from "@/lib/db/schema/products";
import { orders, orderFieldValues, orderMediaAllocations, mediaParticipations } from "@/lib/db/schema/orders";
import { users } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import type { MediaListQuery, CreateMediaInput, UpdateMediaInput, PayloadFieldInput, ProductMediaMappingInput } from "./media.types";

type MediaStatus = NonNullable<typeof mediaSources.$inferInsert["status"]>;
type AdapterType = typeof mediaSources.$inferInsert["adapterType"];
type OperationMode = NonNullable<typeof mediaSources.$inferInsert["operationMode"]>;
type ValueSource = NonNullable<typeof mediaPayloadFields.$inferInsert["valueSource"]>;

export class MediaService {
    constructor(private db: Database) {}

    async listMedia(query: MediaListQuery) {
        const { page, perPage, status, adapterType, search } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (status) conditions.push(eq(mediaSources.status, status as MediaStatus));
        if (adapterType) conditions.push(eq(mediaSources.adapterType, adapterType as AdapterType));
        if (search) {
            conditions.push(
                or(
                    like(mediaSources.name, `%${search}%`),
                    like(mediaSources.code, `%${search}%`),
                )!,
            );
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        const [rows, totalResult] = await Promise.all([
            this.db.select().from(mediaSources).where(where)
                .orderBy(asc(mediaSources.sortOrder), asc(mediaSources.id))
                .limit(perPage).offset(offset),
            this.db.select({ cnt: count() }).from(mediaSources).where(where).get(),
        ]);

        return { data: rows, total: totalResult?.cnt ?? 0, page, perPage };
    }

    /**
     * 매체 순서 일괄 업데이트.
     * orderedIds 배열의 인덱스를 sort_order 로 저장 (0부터 시작).
     */
    async reorderMedia(orderedIds: number[]) {
        if (orderedIds.length === 0) return { updated: 0 };

        const existing = await this.db.select({ id: mediaSources.id }).from(mediaSources)
            .where(inArray(mediaSources.id, orderedIds));
        if (existing.length !== orderedIds.length) {
            throw new MediaError("MEDIA_NOT_FOUND", "존재하지 않는 매체가 포함됐습니다");
        }

        const now = new Date().toISOString();
        for (let i = 0; i < orderedIds.length; i++) {
            await this.db.update(mediaSources)
                .set({ sortOrder: i, updatedAt: now })
                .where(eq(mediaSources.id, orderedIds[i]));
        }
        return { updated: orderedIds.length };
    }

    async getMediaById(id: number) {
        return (await this.db.select().from(mediaSources).where(eq(mediaSources.id, id)).get()) ?? null;
    }

    async createMedia(input: CreateMediaInput, createdBy?: number) {
        const existing = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.code, input.code)).get();
        if (existing) throw new MediaError("CODE_EXISTS", "이미 사용 중인 코드입니다");

        const result = await this.db.insert(mediaSources).values({
            name: input.name,
            code: input.code,
            adapterType: input.adapterType as AdapterType,
            apiEndpoint: input.apiEndpoint ?? null,
            apiKey: input.apiKey ?? null,
            apiSecret: input.apiSecret ?? null,
            webhookUrl: input.webhookUrl ?? null,
            hmacSecret: input.hmacSecret ?? null,
            offerwall: input.offerwall ?? 0,
            fetchInterval: input.fetchInterval,
            fieldMappingJson: input.fieldMappingJson ?? null,
            configJson: input.configJson ?? null,
            operationMode: (input.operationMode ?? "self") as OperationMode,
            allowedIps: input.allowedIps ?? null,
            managerUserId: input.managerUserId ?? null,
            createdBy: createdBy ?? null,
        }).returning();

        const created = result[0];
        if (input.managerUserId) {
            await this.syncManagerMediaId(created.id, null, input.managerUserId);
        }
        return created;
    }

    async updateMedia(id: number, input: UpdateMediaInput, updatedBy?: number) {
        const media = await this.db.select({
            id: mediaSources.id,
            code: mediaSources.code,
            managerUserId: mediaSources.managerUserId,
        }).from(mediaSources).where(eq(mediaSources.id, id)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        if (input.code && input.code !== media.code) {
            const dupe = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.code, input.code)).get();
            if (dupe) throw new MediaError("CODE_EXISTS", "이미 사용 중인 코드입니다");
        }

        const result = await this.db.update(mediaSources).set({
            ...input,
            adapterType: input.adapterType as AdapterType | undefined,
            status: input.status as MediaStatus | undefined,
            operationMode: input.operationMode as OperationMode | undefined,
            updatedBy: updatedBy ?? undefined,
            updatedAt: new Date().toISOString(),
        }).where(eq(mediaSources.id, id)).returning();

        if ("managerUserId" in input && input.managerUserId !== media.managerUserId) {
            await this.syncManagerMediaId(id, media.managerUserId, input.managerUserId ?? null);
        }

        return result[0];
    }

    /**
     * media_sources.manager_user_id 와 users.media_id 를 동기화.
     * - 이전 담당자가 있으면 그 유저의 media_id 를 null 로 해제 (단, 다른 매체의 담당자가 아닌 경우만)
     * - 신규 담당자가 있으면 그 유저의 media_id 를 설정
     */
    private async syncManagerMediaId(mediaId: number, prevUserId: number | null, nextUserId: number | null) {
        if (prevUserId && prevUserId !== nextUserId) {
            await this.db.update(users)
                .set({ mediaId: null, updatedAt: new Date().toISOString() })
                .where(and(eq(users.id, prevUserId), eq(users.mediaId, mediaId))!);
        }
        if (nextUserId) {
            await this.db.update(users)
                .set({ mediaId, updatedAt: new Date().toISOString() })
                .where(eq(users.id, nextUserId));
        }
    }

    async suspendMedia(id: number) {
        const media = await this.db.select({ id: mediaSources.id, status: mediaSources.status }).from(mediaSources).where(eq(mediaSources.id, id)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");
        if (media.status === "suspended") throw new MediaError("ALREADY_SUSPENDED", "이미 정지된 매체입니다");

        await this.db.update(mediaSources).set({ status: "suspended", updatedAt: new Date().toISOString() }).where(eq(mediaSources.id, id));
        return { id };
    }

    async toggleKillSwitch(id: number) {
        const media = await this.db.select({ id: mediaSources.id, killSwitch: mediaSources.killSwitch }).from(mediaSources).where(eq(mediaSources.id, id)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const newValue = media.killSwitch ? 0 : 1;
        await this.db.update(mediaSources).set({ killSwitch: newValue, updatedAt: new Date().toISOString() }).where(eq(mediaSources.id, id));
        return { id, killSwitch: newValue };
    }

    // ─── 매체 × 세부유형 설정 ───

    async listMediaProductSettings(mediaId: number) {
        return this.db.select().from(mediaProductSettings)
            .where(eq(mediaProductSettings.mediaId, mediaId))
            .orderBy(asc(mediaProductSettings.productTypeCode), asc(mediaProductSettings.subTypeCode));
    }

    /**
     * 매체의 세부유형 설정 일괄 교체.
     * 입력에 없는 sub_type_code 행은 삭제, 있는 행은 upsert.
     */
    async replaceMediaProductSettings(mediaId: number, settings: Array<{
        subTypeCode: string;
        productTypeCode: string;
        apiEnabled: number;
        sortMethod: string;
        dailyMaxParticipation: number;
        rejoinLimitDays: number;
        unitPrice: number;
    }>) {
        const media = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const codes = settings.map((s) => s.subTypeCode);
        if (new Set(codes).size !== codes.length) {
            throw new MediaError("DUPLICATE_SUBTYPE", "세부유형이 중복되었습니다");
        }

        await this.db.delete(mediaProductSettings).where(eq(mediaProductSettings.mediaId, mediaId));

        if (settings.length === 0) return [];

        const CHUNK = 5;
        const results = [];
        for (let i = 0; i < settings.length; i += CHUNK) {
            const chunk = settings.slice(i, i + CHUNK).map((s) => ({
                mediaId,
                subTypeCode: s.subTypeCode,
                productTypeCode: s.productTypeCode,
                apiEnabled: s.apiEnabled,
                sortMethod: s.sortMethod as "sequential" | "random" | "place_sort" | "least_participation",
                dailyMaxParticipation: s.dailyMaxParticipation,
                rejoinLimitDays: s.rejoinLimitDays,
                unitPrice: s.unitPrice,
            }));
            const inserted = await this.db.insert(mediaProductSettings).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    // ─── 매체 페이로드 필드 (포스트백 빌더) ───

    async listPayloadFields(mediaId: number, productId: number) {
        return this.db.select().from(mediaPayloadFields)
            .where(and(eq(mediaPayloadFields.mediaId, mediaId), eq(mediaPayloadFields.productId, productId)))
            .orderBy(asc(mediaPayloadFields.sortOrder), asc(mediaPayloadFields.id));
    }

    /**
     * (매체, 상품) 조합의 페이로드 필드 일괄 교체.
     * 기존 필드 모두 삭제 후 재삽입.
     */
    async replacePayloadFields(mediaId: number, productId: number, fields: PayloadFieldInput[]) {
        const media = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const product = await this.db.select({ id: products.id }).from(products).where(eq(products.id, productId)).get();
        if (!product) throw new MediaError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");

        const keys = fields.map((f) => f.fieldKey);
        if (new Set(keys).size !== keys.length) {
            throw new MediaError("DUPLICATE_KEY", "필드 키가 중복되었습니다");
        }

        for (const f of fields) {
            if (f.valueSource === "static" && (f.staticValue == null || f.staticValue === "")) {
                throw new MediaError("MISSING_STATIC_VALUE", `필드 '${f.fieldKey}': static_value 필수`);
            }
            if (f.valueSource === "computed" && !f.computedKey) {
                throw new MediaError("MISSING_COMPUTED_KEY", `필드 '${f.fieldKey}': computed_key 필수`);
            }
            if (f.valueSource === "from_product_field" && !f.productFieldKey) {
                throw new MediaError("MISSING_PRODUCT_FIELD_KEY", `필드 '${f.fieldKey}': product_field_key 필수`);
            }
        }

        await this.db.delete(mediaPayloadFields)
            .where(and(eq(mediaPayloadFields.mediaId, mediaId), eq(mediaPayloadFields.productId, productId)));

        if (fields.length === 0) return [];

        const CHUNK = 5;
        const results = [];
        for (let i = 0; i < fields.length; i += CHUNK) {
            const chunk = fields.slice(i, i + CHUNK).map((f) => ({
                mediaId,
                productId,
                fieldKey: f.fieldKey,
                label: f.label,
                fieldType: f.fieldType,
                isRequired: f.isRequired,
                valueSource: f.valueSource as ValueSource,
                staticValue: f.staticValue ?? null,
                computedKey: f.computedKey ?? null,
                productFieldKey: f.productFieldKey ?? null,
                transform: f.transform ?? null,
                sortOrder: f.sortOrder,
            }));
            const inserted = await this.db.insert(mediaPayloadFields).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    // ─── 미션 리스트 응답 필드 (매체별 + 상품 또는 전역) ───

    /**
     * 미션 리스트 필드 조회. productId=null 이면 전역(기본) 필드.
     * 매체에 상품별 필드가 없으면 호출 시점에서 전역 필드를 fallback 으로 씀.
     */
    async listMissionFields(mediaId: number, productId: number | null) {
        if (productId == null) {
            return this.db.select().from(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), sql`${mediaMissionFields.productId} IS NULL`))
                .orderBy(asc(mediaMissionFields.sortOrder), asc(mediaMissionFields.id));
        }
        return this.db.select().from(mediaMissionFields)
            .where(and(eq(mediaMissionFields.mediaId, mediaId), eq(mediaMissionFields.productId, productId)))
            .orderBy(asc(mediaMissionFields.sortOrder), asc(mediaMissionFields.id));
    }

    /** (매체, 상품) 미션 필드 일괄 교체. productId=null = 전역 기본값. */
    async replaceMissionFields(mediaId: number, productId: number | null, fields: PayloadFieldInput[]) {
        const media = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        if (productId != null) {
            const p = await this.db.select({ id: products.id }).from(products).where(eq(products.id, productId)).get();
            if (!p) throw new MediaError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        const keys = fields.map((f) => f.fieldKey);
        if (new Set(keys).size !== keys.length) {
            throw new MediaError("DUPLICATE_KEY", "필드 키가 중복되었습니다");
        }

        for (const f of fields) {
            if (f.valueSource === "static" && (f.staticValue == null || f.staticValue === "")) {
                throw new MediaError("MISSING_STATIC_VALUE", `필드 '${f.fieldKey}': static_value 필수`);
            }
            if (f.valueSource === "computed" && !f.computedKey) {
                throw new MediaError("MISSING_COMPUTED_KEY", `필드 '${f.fieldKey}': computed_key 필수`);
            }
            if (f.valueSource === "from_product_field" && !f.productFieldKey) {
                throw new MediaError("MISSING_PRODUCT_FIELD_KEY", `필드 '${f.fieldKey}': product_field_key 필수`);
            }
        }

        if (productId == null) {
            await this.db.delete(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), sql`${mediaMissionFields.productId} IS NULL`));
        } else {
            await this.db.delete(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), eq(mediaMissionFields.productId, productId)));
        }

        if (fields.length === 0) return [];

        const CHUNK = 5;
        const results = [];
        for (let i = 0; i < fields.length; i += CHUNK) {
            const chunk = fields.slice(i, i + CHUNK).map((f) => ({
                mediaId,
                productId,
                fieldKey: f.fieldKey,
                label: f.label ?? null,
                fieldType: f.fieldType,
                isRequired: f.isRequired,
                valueSource: f.valueSource as ValueSource,
                staticValue: f.staticValue ?? null,
                computedKey: f.computedKey ?? null,
                productFieldKey: f.productFieldKey ?? null,
                transform: f.transform ?? null,
                sortOrder: f.sortOrder,
            }));
            const inserted = await this.db.insert(mediaMissionFields).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    // ─── 상품 × 매체 매핑 ───

    async listProductMediaMappings(productId: number) {
        return this.db.select().from(productMediaMappings)
            .where(eq(productMediaMappings.productId, productId))
            .orderBy(desc(productMediaMappings.weight), asc(productMediaMappings.mediaId));
    }

    async listLinkedProductsByMedia(mediaId: number) {
        const rows = await this.db
            .select({
                productId: productMediaMappings.productId,
                weight: productMediaMappings.weight,
                isActive: productMediaMappings.isActive,
                productTitle: products.title,
                productType: products.productType,
                subTypeCode: products.subTypeCode,
            })
            .from(productMediaMappings)
            .leftJoin(products, eq(productMediaMappings.productId, products.id))
            .where(eq(productMediaMappings.mediaId, mediaId))
            .orderBy(asc(products.title));
        return rows;
    }

    /**
     * 상품의 매체 매핑 일괄 교체.
     * 활성 매핑의 가중치 합계는 반드시 100이어야 한다 (validator에서 검증).
     */
    async replaceProductMediaMappings(productId: number, mappings: ProductMediaMappingInput[]) {
        const product = await this.db.select({ id: products.id }).from(products).where(eq(products.id, productId)).get();
        if (!product) throw new MediaError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");

        const mediaIds = mappings.map((m) => m.mediaId);
        if (new Set(mediaIds).size !== mediaIds.length) {
            throw new MediaError("DUPLICATE_MEDIA", "매체가 중복되었습니다");
        }
        if (mediaIds.length > 0) {
            const existingMedia = await this.db.select({ id: mediaSources.id })
                .from(mediaSources)
                .where(inArray(mediaSources.id, mediaIds));
            if (existingMedia.length !== mediaIds.length) {
                throw new MediaError("MEDIA_NOT_FOUND", "존재하지 않는 매체가 포함됐습니다");
            }
        }

        await this.db.delete(productMediaMappings).where(eq(productMediaMappings.productId, productId));

        if (mappings.length === 0) return [];

        const CHUNK = 10;
        const results = [];
        for (let i = 0; i < mappings.length; i += CHUNK) {
            const chunk = mappings.slice(i, i + CHUNK).map((m) => ({
                productId,
                mediaId: m.mediaId,
                weight: m.weight,
                isActive: m.isActive,
            }));
            const inserted = await this.db.insert(productMediaMappings).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    /**
     * 매체에게 제공할 미션 리스트 (allocation 단위).
     * - 조건:
     *   1) orders.status='running'
     *   2) order_media_allocations 에 해당 매체 × 주문의 활성 할당 존재
     *   3) allocation.consumed_quantity < allocation.allocated_quantity (잔여 > 0)
     *   4) orders.start_date IS NULL OR start_date <= today
     *      orders.end_date IS NULL OR end_date >= today
     *   5) 세부유형이 media_product_settings.apiEnabled=1
     */
    async listMissionsForMedia(mediaId: number) {
        const today = new Date().toISOString().slice(0, 10);

        const rows = await this.db
            .select({
                allocationId: orderMediaAllocations.id,
                orderId: orders.id,
                productId: products.id,
                productTitle: products.title,
                productDescription: products.description,
                productType: products.productType,
                subTypeCode: products.subTypeCode,
                startDate: orders.startDate,
                endDate: orders.endDate,
                weight: orderMediaAllocations.weight,
                allocatedQuantity: orderMediaAllocations.allocatedQuantity,
                consumedQuantity: orderMediaAllocations.consumedQuantity,
                unitCost: orderMediaAllocations.unitCost,
                sortMethod: mediaProductSettings.sortMethod,
                dailyMaxParticipation: mediaProductSettings.dailyMaxParticipation,
                rejoinLimitDays: mediaProductSettings.rejoinLimitDays,
                apiEnabled: mediaProductSettings.apiEnabled,
            })
            .from(orderMediaAllocations)
            .innerJoin(orders, eq(orderMediaAllocations.orderId, orders.id))
            .innerJoin(products, eq(orders.productId, products.id))
            .leftJoin(
                mediaProductSettings,
                and(
                    eq(mediaProductSettings.mediaId, mediaId),
                    eq(mediaProductSettings.subTypeCode, products.subTypeCode),
                )!,
            )
            .where(and(
                eq(orderMediaAllocations.mediaId, mediaId),
                eq(orderMediaAllocations.isActive, 1),
                eq(orders.status, "running"),
                eq(products.isActive, 1),
                sql`${orderMediaAllocations.consumedQuantity} < ${orderMediaAllocations.allocatedQuantity}`,
                or(sql`${orders.startDate} IS NULL`, lte(orders.startDate, today))!,
                or(sql`${orders.endDate} IS NULL`, gte(orders.endDate, today))!,
            )!)
            .orderBy(desc(orderMediaAllocations.weight), asc(orders.id));

        const enabled = rows.filter((r) => r.apiEnabled === 1);
        if (enabled.length === 0) return [];

        // 주문별 동적 필드값
        const orderIds = enabled.map((r) => r.orderId);
        const fieldRows = orderIds.length > 0
            ? await this.db
                .select({
                    orderId: orderFieldValues.orderId,
                    fieldKey: orderFieldValues.fieldKey,
                    fieldValue: orderFieldValues.fieldValue,
                })
                .from(orderFieldValues)
                .where(inArray(orderFieldValues.orderId, orderIds))
            : [];

        const fieldsByOrder = new Map<number, Record<string, string>>();
        for (const f of fieldRows) {
            const map = fieldsByOrder.get(f.orderId) ?? {};
            map[f.fieldKey] = f.fieldValue;
            fieldsByOrder.set(f.orderId, map);
        }

        // 매체의 미션 필드 정의 prefetch (상품별 + 전역)
        const allMissionFields = await this.db.select().from(mediaMissionFields)
            .where(eq(mediaMissionFields.mediaId, mediaId))
            .orderBy(asc(mediaMissionFields.sortOrder), asc(mediaMissionFields.id));

        const globalFields = allMissionFields.filter((f) => f.productId == null);
        const perProductFields = new Map<number, typeof allMissionFields>();
        for (const f of allMissionFields) {
            if (f.productId != null) {
                const list = perProductFields.get(f.productId) ?? [];
                list.push(f);
                perProductFields.set(f.productId, list);
            }
        }

        return enabled.map((r) => {
            const fv = fieldsByOrder.get(r.orderId) ?? {};
            const titleFromField = fv.keyword ?? fv.search_keyword ?? fv.place_name ?? fv.mall_name ?? fv.title;
            const titleWithKeyword = titleFromField ? `[${r.productTitle}] ${titleFromField}` : r.productTitle;

            // computed 값 카탈로그
            const computed: Record<string, unknown> = {
                allocation_id: r.allocationId,
                order_id: r.orderId,
                campaign_id: r.orderId,
                campaign_code: `${r.subTypeCode}_${r.productId}`,
                product_id: r.productId,
                product_type: r.productType,
                sub_type_code: r.subTypeCode,
                product_title: r.productTitle,
                description: r.productDescription,
                title_with_keyword: titleWithKeyword,
                price: r.unitCost,
                sort_method: r.sortMethod,
                daily_max: r.dailyMaxParticipation,
                rejoin_limit: r.rejoinLimitDays,
                weight: r.weight,
                remaining_qty: r.allocatedQuantity - r.consumedQuantity,
                allocated_qty: r.allocatedQuantity,
                consumed_qty: r.consumedQuantity,
                start_date: r.startDate,
                end_date: r.endDate,
            };

            // 우선순위: 해당 상품 전용 필드 → 전역 필드 → 기본 구조
            const customFields = perProductFields.get(r.productId) ?? globalFields;
            if (customFields.length > 0) {
                return buildMissionItemFromFields(customFields, computed, fv);
            }

            // 기본 구조 (이전 버전 호환)
            return {
                allocationId: r.allocationId,
                campaignId: r.orderId,
                campaignCode: `${r.subTypeCode}_${r.productId}`,
                subTypeCode: r.subTypeCode,
                productId: r.productId,
                productType: r.productType,
                title: titleWithKeyword,
                description: r.productDescription,
                price: r.unitCost,
                sortMethod: r.sortMethod,
                dailyMaxParticipation: r.dailyMaxParticipation,
                rejoinLimitDays: r.rejoinLimitDays,
                weight: r.weight,
                remainingQuantity: r.allocatedQuantity - r.consumedQuantity,
                startDate: r.startDate,
                endDate: r.endDate,
                fields: fv,
            };
        });
    }

    /**
     * 포스트백 페이로드 테스트 발송.
     * - fieldsOverride 가 주어지면 DB 대신 그 필드 정의로 빌드 (저장 전 테스트 가능)
     * - context 로 computed/product_field 값을 주입
     * - overrideUrl 가 주어지면 매체의 webhookUrl 대신 사용
     */
    async testPayloadDispatch(params: {
        mediaId: number;
        productId: number;
        method?: "GET" | "POST";
        overrideUrl?: string | null;
        context?: Record<string, string>;
        fieldsOverride?: PayloadFieldInput[];
        dryRun?: boolean;
    }) {
        const { mediaId, productId, method = "POST", overrideUrl, context = {}, fieldsOverride, dryRun = false } = params;

        const media = await this.db.select().from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const fields = fieldsOverride
            ? [...fieldsOverride].sort((a, b) => a.sortOrder - b.sortOrder)
            : await this.listPayloadFields(mediaId, productId);

        const payload = this.buildPayload(fields, context);

        const url = overrideUrl ?? media.webhookUrl ?? null;
        if (!url) throw new MediaError("NO_WEBHOOK_URL", "매체 webhookUrl 이 설정되지 않았고, 테스트 URL도 입력되지 않았습니다");

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (media.hmacSecret) {
            headers["X-HMAC-Signature"] = await hmacSign(media.hmacSecret, JSON.stringify(payload));
        }

        let finalUrl = url;
        let bodyStr: string | null = null;
        if (method === "GET") {
            const qs = new URLSearchParams();
            for (const [k, v] of Object.entries(payload)) qs.append(k, String(v ?? ""));
            finalUrl = url + (url.includes("?") ? "&" : "?") + qs.toString();
        } else {
            bodyStr = JSON.stringify(payload);
        }

        const request = { url: finalUrl, method, headers, payload, body: bodyStr };

        if (dryRun) {
            return { request, response: null, error: null, latencyMs: 0 };
        }

        const started = Date.now();
        try {
            const res = await fetch(finalUrl, { method, headers, body: bodyStr ?? undefined });
            const latencyMs = Date.now() - started;
            const responseBody = await res.text();
            const responseHeaders: Record<string, string> = {};
            res.headers.forEach((v, k) => { responseHeaders[k] = v; });
            return {
                request,
                response: { status: res.status, statusText: res.statusText, headers: responseHeaders, body: responseBody },
                error: null,
                latencyMs,
            };
        } catch (e) {
            return {
                request,
                response: null,
                error: e instanceof Error ? e.message : "발송 실패",
                latencyMs: Date.now() - started,
            };
        }
    }

    private buildPayload(fields: Array<PayloadFieldInput | typeof mediaPayloadFields.$inferSelect>, context: Record<string, string>): Record<string, unknown> {
        const now = new Date();
        const computed: Record<string, string> = {
            now_iso: now.toISOString(),
            now_unix: String(Math.floor(now.getTime() / 1000)),
            today_ymd: now.toISOString().slice(0, 10),
            hmac_sig: "__placeholder_hmac__",
            ...context,
        };

        const out: Record<string, unknown> = {};
        for (const f of fields) {
            let value: string | null = null;
            if (f.valueSource === "static") value = f.staticValue ?? "";
            else if (f.valueSource === "computed") {
                const key = f.computedKey ?? "";
                value = computed[key] ?? context[key] ?? "";
            } else if (f.valueSource === "from_product_field") {
                value = context[f.productFieldKey ?? ""] ?? "";
            }

            if (f.transform && value != null) {
                value = applyTransform(value, f.transform);
            }
            out[f.fieldKey] = value;
        }
        return out;
    }

    /**
     * 매체 참여 기록.
     * - allocation 잔여 체크 → consumed++ → participation append
     * - externalTransactionId 중복 시 DUPLICATE_TX 에러 (unique index)
     * - allocation 이 소진(consumed == allocated) 되면 isActive=0 자동 전환
     */
    async recordParticipation(params: {
        allocationId: number;
        externalUserKey?: string | null;
        externalTransactionId?: string | null;
        ipAddress?: string | null;
        rawPayload?: unknown;
    }) {
        const { allocationId, externalUserKey, externalTransactionId, ipAddress, rawPayload } = params;

        const alloc = await this.db.select().from(orderMediaAllocations)
            .where(eq(orderMediaAllocations.id, allocationId)).get();
        if (!alloc) throw new MediaError("ALLOCATION_NOT_FOUND", "할당을 찾을 수 없습니다");
        if (alloc.isActive === 0) throw new MediaError("ALLOCATION_INACTIVE", "비활성 할당입니다");
        if (alloc.consumedQuantity >= alloc.allocatedQuantity) {
            throw new MediaError("ALLOCATION_EXHAUSTED", "잔여 수량이 없습니다");
        }

        if (externalTransactionId) {
            const dupe = await this.db.select({ id: mediaParticipations.id })
                .from(mediaParticipations)
                .where(and(
                    eq(mediaParticipations.mediaId, alloc.mediaId),
                    eq(mediaParticipations.externalTransactionId, externalTransactionId),
                )!)
                .get();
            if (dupe) throw new MediaError("DUPLICATE_TX", "이미 처리된 거래 ID 입니다");
        }

        const now = new Date().toISOString();
        const [participation] = await this.db.insert(mediaParticipations).values({
            allocationId: alloc.id,
            orderId: alloc.orderId,
            mediaId: alloc.mediaId,
            externalUserKey: externalUserKey ?? null,
            externalTransactionId: externalTransactionId ?? null,
            unitCost: alloc.unitCost,
            status: "confirmed",
            ipAddress: ipAddress ?? null,
            rawPayload: rawPayload ? JSON.stringify(rawPayload) : null,
            createdAt: now,
        }).returning();

        const newConsumed = alloc.consumedQuantity + 1;
        const exhausted = newConsumed >= alloc.allocatedQuantity;
        await this.db.update(orderMediaAllocations).set({
            consumedQuantity: newConsumed,
            isActive: exhausted ? 0 : alloc.isActive,
            updatedAt: now,
        }).where(eq(orderMediaAllocations.id, alloc.id));

        return participation;
    }

    /** 주문의 매체별 집계 (진행률 + 비용) */
    async getOrderMediaSummary(orderId: number) {
        const rows = await this.db
            .select({
                allocationId: orderMediaAllocations.id,
                mediaId: orderMediaAllocations.mediaId,
                mediaName: mediaSources.name,
                mediaCode: mediaSources.code,
                weight: orderMediaAllocations.weight,
                dailyQuantity: orderMediaAllocations.dailyQuantity,
                allocatedQuantity: orderMediaAllocations.allocatedQuantity,
                consumedQuantity: orderMediaAllocations.consumedQuantity,
                unitCost: orderMediaAllocations.unitCost,
                startDate: orderMediaAllocations.startDate,
                endDate: orderMediaAllocations.endDate,
                isActive: orderMediaAllocations.isActive,
            })
            .from(orderMediaAllocations)
            .leftJoin(mediaSources, eq(mediaSources.id, orderMediaAllocations.mediaId))
            .where(eq(orderMediaAllocations.orderId, orderId))
            .orderBy(desc(orderMediaAllocations.weight));

        return rows.map((r) => ({
            ...r,
            remainingQuantity: r.allocatedQuantity - r.consumedQuantity,
            totalCost: r.consumedQuantity * r.unitCost,
        }));
    }

    /**
     * 특정 allocation 의 참여 로그 (append-only) 페이지네이션.
     * - 최신순, 기본 50개
     */
    async listAllocationParticipations(allocationId: number, opts: { page?: number; perPage?: number } = {}) {
        const page = Math.max(1, opts.page ?? 1);
        const perPage = Math.min(200, Math.max(1, opts.perPage ?? 50));
        const offset = (page - 1) * perPage;

        const [rows, totalRow] = await Promise.all([
            this.db.select({
                id: mediaParticipations.id,
                allocationId: mediaParticipations.allocationId,
                orderId: mediaParticipations.orderId,
                mediaId: mediaParticipations.mediaId,
                externalUserKey: mediaParticipations.externalUserKey,
                externalTransactionId: mediaParticipations.externalTransactionId,
                unitCost: mediaParticipations.unitCost,
                status: mediaParticipations.status,
                ipAddress: mediaParticipations.ipAddress,
                createdAt: mediaParticipations.createdAt,
            })
                .from(mediaParticipations)
                .where(eq(mediaParticipations.allocationId, allocationId))
                .orderBy(desc(mediaParticipations.createdAt))
                .limit(perPage).offset(offset),
            this.db.select({ cnt: count() })
                .from(mediaParticipations)
                .where(eq(mediaParticipations.allocationId, allocationId))
                .get(),
        ]);

        return { data: rows, total: totalRow?.cnt ?? 0, page, perPage };
    }

    /**
     * 주문 단위 참여 로그 — 모든 매체의 participations 합산.
     * includeAll=true 면 pagination 없이 전체 반환 (CSV 다운로드용).
     */
    async listOrderParticipations(orderId: number, opts: { page?: number; perPage?: number; includeAll?: boolean } = {}) {
        const page = Math.max(1, opts.page ?? 1);
        const perPage = Math.min(200, Math.max(1, opts.perPage ?? 50));
        const offset = (page - 1) * perPage;

        const baseQuery = this.db.select({
            id: mediaParticipations.id,
            allocationId: mediaParticipations.allocationId,
            orderId: mediaParticipations.orderId,
            mediaId: mediaParticipations.mediaId,
            mediaName: mediaSources.name,
            mediaCode: mediaSources.code,
            externalUserKey: mediaParticipations.externalUserKey,
            externalTransactionId: mediaParticipations.externalTransactionId,
            unitCost: mediaParticipations.unitCost,
            status: mediaParticipations.status,
            ipAddress: mediaParticipations.ipAddress,
            createdAt: mediaParticipations.createdAt,
        })
            .from(mediaParticipations)
            .leftJoin(mediaSources, eq(mediaParticipations.mediaId, mediaSources.id))
            .where(eq(mediaParticipations.orderId, orderId))
            .orderBy(desc(mediaParticipations.createdAt));

        if (opts.includeAll) {
            const rows = await baseQuery;
            return { data: rows, total: rows.length, page: 1, perPage: rows.length };
        }

        const [rows, totalRow] = await Promise.all([
            baseQuery.limit(perPage).offset(offset),
            this.db.select({ cnt: count() })
                .from(mediaParticipations)
                .where(eq(mediaParticipations.orderId, orderId))
                .get(),
        ]);

        return { data: rows, total: totalRow?.cnt ?? 0, page, perPage };
    }

    /** 매체별 정산 (기간 필터 가능) */
    async getMediaSettlement(params: { mediaId?: number; from?: string; to?: string }) {
        const { mediaId, from, to } = params;
        const conds = [eq(mediaParticipations.status, "confirmed")];
        if (mediaId) conds.push(eq(mediaParticipations.mediaId, mediaId));
        if (from) conds.push(gte(mediaParticipations.createdAt, from));
        if (to) conds.push(lte(mediaParticipations.createdAt, to + "T23:59:59"));

        const rows = await this.db
            .select({
                mediaId: mediaParticipations.mediaId,
                mediaName: mediaSources.name,
                mediaCode: mediaSources.code,
                participationCount: count(),
                totalCost: sql<number>`SUM(${mediaParticipations.unitCost})`,
            })
            .from(mediaParticipations)
            .leftJoin(mediaSources, eq(mediaSources.id, mediaParticipations.mediaId))
            .where(and(...conds)!)
            .groupBy(mediaParticipations.mediaId)
            .orderBy(desc(sql`SUM(${mediaParticipations.unitCost})`));

        return rows;
    }

    /**
     * X-API-KEY 로 매체 조회. 매칭되지 않으면 null.
     */
    async getMediaByApiKey(code: string, apiKey: string) {
        const row = await this.db.select().from(mediaSources)
            .where(and(eq(mediaSources.code, code), eq(mediaSources.apiKey, apiKey))!)
            .get();
        return row ?? null;
    }
}

export class MediaError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "MediaError";
    }
}

function applyTransform(value: string, transform: string): string {
    switch (transform) {
        case "uppercase": return value.toUpperCase();
        case "lowercase": return value.toLowerCase();
        case "trim": return value.trim();
        case "format_date_ymd": {
            const d = new Date(value);
            return Number.isNaN(d.getTime()) ? value : d.toISOString().slice(0, 10);
        }
        case "format_date_iso": {
            const d = new Date(value);
            return Number.isNaN(d.getTime()) ? value : d.toISOString();
        }
        case "json_array_first": {
            try {
                const arr = JSON.parse(value);
                return Array.isArray(arr) && arr.length > 0 ? String(arr[0]) : value;
            } catch { return value; }
        }
        case "to_string": return String(value);
        case "to_number": {
            const n = Number(value);
            return Number.isFinite(n) ? String(n) : value;
        }
        default: return value;
    }
}

/**
 * 미션 리스트 응답 한 건을 설정된 필드 정의로 빌드.
 * 각 필드의 valueSource 에 따라 computed / static / from_product_field 로 값 해석.
 */
function buildMissionItemFromFields(
    fields: Array<typeof mediaMissionFields.$inferSelect>,
    computed: Record<string, unknown>,
    orderFieldValues: Record<string, string>,
): Record<string, unknown> {
    const item: Record<string, unknown> = {};
    for (const f of fields) {
        let value: unknown = null;
        if (f.valueSource === "static") {
            value = f.staticValue ?? null;
        } else if (f.valueSource === "computed") {
            value = f.computedKey && f.computedKey in computed ? computed[f.computedKey] : null;
        } else if (f.valueSource === "from_product_field") {
            value = f.productFieldKey ? (orderFieldValues[f.productFieldKey] ?? null) : null;
        }
        if (f.transform && typeof value === "string") {
            value = applyTransform(value, f.transform);
        }
        // 타입 변환
        if (value != null && f.fieldType === "NUMBER") {
            const n = Number(value);
            if (Number.isFinite(n)) value = n;
        }
        item[f.fieldKey] = value;
    }
    return item;
}

async function hmacSign(secret: string, message: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
    );
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
    return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
