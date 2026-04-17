import { eq, and, like, desc, count } from "drizzle-orm";
import {
    products,
    productFields,
    productFieldGroups,
    productSubTypes,
    productTypes,
    SCHEDULE_QUANTITY_GROUP_CODE,
} from "@/lib/db/schema/products";
import { orders } from "@/lib/db/schema/orders";
import { mediaProductSettings } from "@/lib/db/schema/media";
import type { Database } from "@/lib/db";
import type {
    CreateProductInput,
    UpdateProductInput,
    ProductListQuery,
    CreateSubTypeInput,
    UpdateSubTypeInput,
    ProductFieldInput,
    CreateFieldGroupInput,
    UpdateFieldGroupInput,
} from "./product.types";

export class ProductService {
    constructor(private db: Database) {}

    // ─── 상품 유형 (대분류) ───

    async listProductTypes() {
        return this.db
            .select()
            .from(productTypes)
            .orderBy(productTypes.sortOrder);
    }

    async createProductType(input: { code: string; name: string; description?: string; hasFulfillment?: number; sortOrder?: number }) {
        const existing = await this.db.select({ id: productTypes.id }).from(productTypes).where(eq(productTypes.code, input.code)).get();
        if (existing) throw new ProductError("CODE_EXISTS", "이미 사용 중인 코드입니다");
        const result = await this.db.insert(productTypes).values(input).returning();
        return result[0];
    }

    async updateProductType(id: number, input: { code?: string; name?: string; description?: string | null; hasFulfillment?: number; sortOrder?: number; isActive?: number }) {
        const pt = await this.db.select({ id: productTypes.id, code: productTypes.code }).from(productTypes).where(eq(productTypes.id, id)).get();
        if (!pt) throw new ProductError("NOT_FOUND", "상품 유형을 찾을 수 없습니다");

        // code 변경 시 중복 체크 + 참조 테이블 cascade
        if (input.code && input.code !== pt.code) {
            const dupe = await this.db.select({ id: productTypes.id }).from(productTypes).where(eq(productTypes.code, input.code)).get();
            if (dupe) throw new ProductError("CODE_EXISTS", "이미 사용 중인 코드입니다");

            // cascade: products.productType, productSubTypes.productType, mediaProductSettings.productTypeCode
            await this.db.update(products).set({ productType: input.code }).where(eq(products.productType, pt.code));
            await this.db.update(productSubTypes).set({ productType: input.code }).where(eq(productSubTypes.productType, pt.code));
            await this.db.update(mediaProductSettings).set({ productTypeCode: input.code }).where(eq(mediaProductSettings.productTypeCode, pt.code));
        }

        const result = await this.db.update(productTypes).set(input).where(eq(productTypes.id, id)).returning();
        return result[0];
    }

    async deleteProductType(id: number) {
        const pt = await this.db.select({ id: productTypes.id, code: productTypes.code }).from(productTypes).where(eq(productTypes.id, id)).get();
        if (!pt) throw new ProductError("NOT_FOUND", "상품 유형을 찾을 수 없습니다");

        // 참조 확인
        const [productCount, subCount, settingCount] = await Promise.all([
            this.db.select({ c: count() }).from(products).where(eq(products.productType, pt.code)).get(),
            this.db.select({ c: count() }).from(productSubTypes).where(eq(productSubTypes.productType, pt.code)).get(),
            this.db.select({ c: count() }).from(mediaProductSettings).where(eq(mediaProductSettings.productTypeCode, pt.code)).get(),
        ]);
        const refs: string[] = [];
        if ((productCount?.c ?? 0) > 0) refs.push(`상품 ${productCount?.c}개`);
        if ((subCount?.c ?? 0) > 0) refs.push(`세부유형 ${subCount?.c}개`);
        if ((settingCount?.c ?? 0) > 0) refs.push(`매체 설정 ${settingCount?.c}개`);
        if (refs.length > 0) {
            throw new ProductError("IN_USE", `사용 중이라 삭제 불가: ${refs.join(", ")}`);
        }

        await this.db.delete(productTypes).where(eq(productTypes.id, id));
        return { id };
    }

    // ─── 세부 유형 ───

    async listSubTypes(productType?: string) {
        if (productType) {
            return this.db
                .select()
                .from(productSubTypes)
                .where(eq(productSubTypes.productType, productType))
                .orderBy(productSubTypes.sortOrder);
        }
        return this.db
            .select()
            .from(productSubTypes)
            .orderBy(productSubTypes.productType, productSubTypes.sortOrder);
    }

    async createSubType(input: CreateSubTypeInput) {
        const existing = await this.db
            .select({ id: productSubTypes.id })
            .from(productSubTypes)
            .where(
                and(
                    eq(productSubTypes.productType, input.productType),
                    eq(productSubTypes.code, input.code),
                ),
            )
            .get();

        if (existing) {
            throw new ProductError("CODE_EXISTS", "이미 사용 중인 코드입니다");
        }

        const result = await this.db
            .insert(productSubTypes)
            .values(input)
            .returning();

        return result[0];
    }

    async updateSubType(id: number, input: UpdateSubTypeInput) {
        const sub = await this.db
            .select({ id: productSubTypes.id, code: productSubTypes.code, productType: productSubTypes.productType })
            .from(productSubTypes)
            .where(eq(productSubTypes.id, id))
            .get();

        if (!sub) {
            throw new ProductError("NOT_FOUND", "세부 유형을 찾을 수 없습니다");
        }

        // code 변경 시 중복 체크 + 참조 테이블 cascade
        if (input.code && input.code !== sub.code) {
            const dupe = await this.db
                .select({ id: productSubTypes.id })
                .from(productSubTypes)
                .where(and(eq(productSubTypes.productType, sub.productType), eq(productSubTypes.code, input.code)))
                .get();
            if (dupe) throw new ProductError("CODE_EXISTS", "이미 사용 중인 코드입니다");

            await this.db.update(products).set({ subTypeCode: input.code })
                .where(and(eq(products.productType, sub.productType), eq(products.subTypeCode, sub.code)));
            await this.db.update(mediaProductSettings).set({ subTypeCode: input.code })
                .where(eq(mediaProductSettings.subTypeCode, sub.code));
        }

        const result = await this.db
            .update(productSubTypes)
            .set(input)
            .where(eq(productSubTypes.id, id))
            .returning();

        return result[0];
    }

    async deleteSubType(id: number) {
        const sub = await this.db
            .select({ id: productSubTypes.id, code: productSubTypes.code, productType: productSubTypes.productType })
            .from(productSubTypes)
            .where(eq(productSubTypes.id, id))
            .get();

        if (!sub) {
            throw new ProductError("NOT_FOUND", "세부 유형을 찾을 수 없습니다");
        }

        const [productCount, settingCount] = await Promise.all([
            this.db.select({ c: count() }).from(products)
                .where(and(eq(products.productType, sub.productType), eq(products.subTypeCode, sub.code))).get(),
            this.db.select({ c: count() }).from(mediaProductSettings)
                .where(eq(mediaProductSettings.subTypeCode, sub.code)).get(),
        ]);
        const refs: string[] = [];
        if ((productCount?.c ?? 0) > 0) refs.push(`상품 ${productCount?.c}개`);
        if ((settingCount?.c ?? 0) > 0) refs.push(`매체 설정 ${settingCount?.c}개`);
        if (refs.length > 0) {
            throw new ProductError("IN_USE", `사용 중이라 삭제 불가: ${refs.join(", ")}`);
        }

        await this.db.delete(productSubTypes).where(eq(productSubTypes.id, id));

        return { id };
    }

    // ─── 상품 ───

    async listProducts(query: ProductListQuery) {
        const { page, perPage, productType, subTypeCode, isActive, search } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (productType) conditions.push(eq(products.productType, productType));
        if (subTypeCode) conditions.push(eq(products.subTypeCode, subTypeCode));
        if (isActive !== undefined) conditions.push(eq(products.isActive, isActive));
        if (search) conditions.push(like(products.title, `%${search}%`));

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        const [rows, totalResult] = await Promise.all([
            this.db
                .select()
                .from(products)
                .where(where)
                .orderBy(desc(products.id))
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(products)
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

    async getProductById(id: number) {
        const product = await this.db
            .select()
            .from(products)
            .where(eq(products.id, id))
            .get();

        if (!product) return null;

        const [fields, groups] = await Promise.all([
            this.db
                .select()
                .from(productFields)
                .where(eq(productFields.productId, id))
                .orderBy(productFields.sortOrder),
            this.db
                .select()
                .from(productFieldGroups)
                .where(eq(productFieldGroups.productId, id))
                .orderBy(productFieldGroups.sortOrder),
        ]);

        return { ...product, fields, groups };
    }

    async createProduct(input: CreateProductInput, createdBy?: number) {
        const result = await this.db
            .insert(products)
            .values({
                productType: input.productType,
                subTypeCode: input.subTypeCode ?? null,
                title: input.title,
                description: input.description ?? null,
                baseCost: input.baseCost,
                minPrice: input.minPrice,
                minQuantity: input.minQuantity,
                maxQuantity: input.maxQuantity,
                minDays: input.minDays,
                quantityMode: input.quantityMode,
                minDailyQuantity: input.minDailyQuantity,
                fieldRenderMode: input.fieldRenderMode,
                defaultFulfillment: input.defaultFulfillment,
                dailyCutoffHour: input.dailyCutoffHour ?? null,
                processWeekends: input.processWeekends,
                processHolidays: input.processHolidays,
                processingLagDays: input.processingLagDays,
                createdBy: createdBy ?? null,
            })
            .returning();

        const created = result[0];

        // 시스템 그룹 자동 생성 (basic, schedule_quantity)
        await this.db.insert(productFieldGroups).values([
            { productId: created.id, code: "basic",              name: "기본 정보",  isSystem: 0, sortOrder: 0 },
            { productId: created.id, code: SCHEDULE_QUANTITY_GROUP_CODE, name: "일정 · 수량", isSystem: 1, sortOrder: 1 },
        ]);

        return created;
    }

    async updateProduct(id: number, input: UpdateProductInput) {
        const product = await this.db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, id))
            .get();

        if (!product) {
            throw new ProductError("NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        if (input.baseCost !== undefined || input.minPrice !== undefined) {
            const current = await this.db
                .select({ baseCost: products.baseCost, minPrice: products.minPrice })
                .from(products)
                .where(eq(products.id, id))
                .get();

            if (current) {
                const newBaseCost = input.baseCost ?? current.baseCost;
                const newMinPrice = input.minPrice ?? current.minPrice;
                if (newBaseCost > newMinPrice) {
                    throw new ProductError(
                        "INVALID_PRICE",
                        "원가(baseCost)는 최소 판매가(minPrice) 이하여야 합니다",
                    );
                }
            }
        }

        const { startMethodRatios, ...rest } = input as typeof input & { startMethodRatios?: Array<{ methodCode: string; weight: number }> | null };
        const patch: Record<string, unknown> = { ...rest, updatedAt: new Date().toISOString() };
        if (startMethodRatios !== undefined) {
            if (startMethodRatios === null || startMethodRatios.length === 0) {
                patch.startMethodRatios = null;
            } else {
                const sum = startMethodRatios.reduce((a, r) => a + r.weight, 0);
                if (sum !== 100) throw new ProductError("INVALID_WEIGHT_SUM", `가중치 합계는 100이어야 합니다 (현재 ${sum})`);
                const codes = startMethodRatios.map((r) => r.methodCode);
                if (new Set(codes).size !== codes.length) throw new ProductError("DUPLICATE_METHOD", "중복된 엔트리 방식 코드가 있습니다");
                patch.startMethodRatios = JSON.stringify(startMethodRatios);
            }
        }

        const result = await this.db
            .update(products)
            .set(patch)
            .where(eq(products.id, id))
            .returning();

        return result[0];
    }

    async deleteProduct(id: number) {
        const product = await this.db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, id))
            .get();

        if (!product) {
            throw new ProductError("NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        await this.db
            .update(products)
            .set({ isActive: 0, updatedAt: new Date().toISOString() })
            .where(eq(products.id, id));

        return { id };
    }

    async hardDeleteProduct(id: number) {
        const product = await this.db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, id))
            .get();

        if (!product) {
            throw new ProductError("NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        const orderCount = await this.db
            .select({ cnt: count() })
            .from(orders)
            .where(eq(orders.productId, id))
            .get();

        if (orderCount && orderCount.cnt > 0) {
            throw new ProductError("HAS_ORDERS", `이 상품에 ${orderCount.cnt}건의 주문이 있어 삭제할 수 없습니다. 비활성화를 이용하세요.`);
        }

        await this.db.delete(productFields).where(eq(productFields.productId, id));
        await this.db.delete(products).where(eq(products.id, id));

        return { id };
    }

    // ─── 상품 필드 ───

    async getProductFields(productId: number) {
        return this.db
            .select()
            .from(productFields)
            .where(eq(productFields.productId, productId))
            .orderBy(productFields.sortOrder);
    }

    async replaceProductFields(productId: number, fields: ProductFieldInput[]) {
        const product = await this.db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, productId))
            .get();

        if (!product) {
            throw new ProductError("NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        // 그룹 매핑 (groupCode → groupId)
        const groupRows = await this.db
            .select({ id: productFieldGroups.id, code: productFieldGroups.code })
            .from(productFieldGroups)
            .where(eq(productFieldGroups.productId, productId));
        const groupCodeToId = new Map(groupRows.map((g) => [g.code, g.id]));
        const validGroupIds = new Set(groupRows.map((g) => g.id));
        const basicGroupId = groupCodeToId.get("basic") ?? null;

        await this.db
            .delete(productFields)
            .where(eq(productFields.productId, productId));

        if (fields.length > 0) {
            const now = new Date().toISOString();
            const rows = fields.map((f) => {
                let groupId: number | null = null;
                if (f.groupId && validGroupIds.has(f.groupId)) groupId = f.groupId;
                else if (f.groupCode && groupCodeToId.has(f.groupCode)) groupId = groupCodeToId.get(f.groupCode)!;
                else groupId = basicGroupId;
                return {
                    productId,
                    groupId,
                    fieldKey: f.fieldKey,
                    fieldType: f.fieldType,
                    label: f.label,
                    placeholder: f.placeholder ?? null,
                    helpText: f.helpText ?? null,
                    isRequired: f.isRequired,
                    defaultValue: f.defaultValue ?? null,
                    optionsJson: f.optionsJson ?? null,
                    validationJson: f.validationJson ?? null,
                    conditionJson: f.conditionJson ?? null,
                    sortOrder: f.sortOrder,
                    createdAt: now,
                    updatedAt: now,
                };
            });
            // D1 파라미터 제한: 컬럼 15개 × 5행 = 75 파라미터로 안전 분할
            const CHUNK = 5;
            for (let i = 0; i < rows.length; i += CHUNK) {
                await this.db.insert(productFields).values(rows.slice(i, i + CHUNK));
            }
        }

        return this.getProductFields(productId);
    }

    // ─── 동적 필드 그룹 ───

    async listFieldGroups(productId: number) {
        return this.db
            .select()
            .from(productFieldGroups)
            .where(eq(productFieldGroups.productId, productId))
            .orderBy(productFieldGroups.sortOrder);
    }

    async createFieldGroup(productId: number, input: CreateFieldGroupInput) {
        const exists = await this.db.select({ id: productFieldGroups.id })
            .from(productFieldGroups)
            .where(and(eq(productFieldGroups.productId, productId), eq(productFieldGroups.code, input.code)))
            .get();
        if (exists) throw new ProductError("CODE_EXISTS", "이미 사용 중인 그룹 코드입니다");

        const result = await this.db.insert(productFieldGroups).values({
            productId,
            code: input.code,
            name: input.name,
            description: input.description ?? null,
            isSystem: 0,
            sortOrder: input.sortOrder,
        }).returning();
        return result[0];
    }

    async updateFieldGroup(groupId: number, input: UpdateFieldGroupInput) {
        const g = await this.db.select().from(productFieldGroups).where(eq(productFieldGroups.id, groupId)).get();
        if (!g) throw new ProductError("NOT_FOUND", "그룹을 찾을 수 없습니다");

        const result = await this.db.update(productFieldGroups)
            .set({ ...input, updatedAt: new Date().toISOString() })
            .where(eq(productFieldGroups.id, groupId))
            .returning();
        return result[0];
    }

    async deleteFieldGroup(groupId: number) {
        const g = await this.db.select().from(productFieldGroups).where(eq(productFieldGroups.id, groupId)).get();
        if (!g) throw new ProductError("NOT_FOUND", "그룹을 찾을 수 없습니다");
        if (g.isSystem === 1) throw new ProductError("SYSTEM_GROUP", "시스템 그룹은 삭제할 수 없습니다");

        // 소속 필드는 basic 그룹으로 이동
        const basic = await this.db.select({ id: productFieldGroups.id })
            .from(productFieldGroups)
            .where(and(eq(productFieldGroups.productId, g.productId), eq(productFieldGroups.code, "basic")))
            .get();
        if (basic) {
            await this.db.update(productFields).set({ groupId: basic.id }).where(eq(productFields.groupId, groupId));
        }
        await this.db.delete(productFieldGroups).where(eq(productFieldGroups.id, groupId));
        return { id: groupId };
    }

    async reorderFieldGroups(productId: number, orderedIds: number[]) {
        // 동일 product 소속 그룹만 정렬
        const all = await this.db.select({ id: productFieldGroups.id })
            .from(productFieldGroups)
            .where(eq(productFieldGroups.productId, productId));
        const allIds = new Set(all.map((g) => g.id));
        const filtered = orderedIds.filter((id) => allIds.has(id));

        for (let i = 0; i < filtered.length; i++) {
            await this.db.update(productFieldGroups)
                .set({ sortOrder: i, updatedAt: new Date().toISOString() })
                .where(eq(productFieldGroups.id, filtered[i]));
        }
        return this.listFieldGroups(productId);
    }
}

export class ProductError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "ProductError";
    }
}
