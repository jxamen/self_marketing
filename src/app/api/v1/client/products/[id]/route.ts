import { NextRequest } from "next/server";
import { eq, and } from "drizzle-orm";
import { getEnv } from "@/lib/env";
import { requireAuth } from "@/lib/middleware/auth";
import { products, productTypes, productFields, productFieldGroups, distributorProducts, clientProductPrices } from "@/lib/db/schema/products";
import { ok, errors } from "@/lib/utils/response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/v1/client/products/:id — 상품 상세 + 동적 필드 (총판 단가) */
export async function GET(req: NextRequest, { params }: Params) {
    try {
        const { db, env } = await getEnv();

        const authResult = await requireAuth(req, env.JWT_SECRET, ["ds_admin", "client"]);
        if (authResult instanceof Response) return authResult;

        const distributorId = authResult.scope.distributorId;
        if (!distributorId) return errors.badRequest("총판 정보가 없습니다");

        const { id } = await params;
        const productId = Number(id);

        // 총판 상품 매핑 확인
        const dp = await db
            .select({ salePrice: distributorProducts.salePrice, retailPrice: distributorProducts.retailPrice })
            .from(distributorProducts)
            .where(and(
                eq(distributorProducts.distributorId, distributorId),
                eq(distributorProducts.productId, productId),
                eq(distributorProducts.isVisible, 1),
            ))
            .get();

        if (!dp) return errors.notFound("상품");

        // 상품 정보
        const product = await db
            .select({
                id: products.id,
                title: products.title,
                description: products.description,
                productType: products.productType,
                productTypeName: productTypes.name,
                subTypeCode: products.subTypeCode,
                minQuantity: products.minQuantity,
                maxQuantity: products.maxQuantity,
                minDays: products.minDays,
                quantityMode: products.quantityMode,
                minDailyQuantity: products.minDailyQuantity,
                fieldRenderMode: products.fieldRenderMode,
                dailyCutoffHour: products.dailyCutoffHour,
                processWeekends: products.processWeekends,
                processHolidays: products.processHolidays,
                processingLagDays: products.processingLagDays,
            })
            .from(products)
            .leftJoin(productTypes, eq(productTypes.code, products.productType))
            .where(and(eq(products.id, productId), eq(products.isActive, 1)))
            .get();

        if (!product) return errors.notFound("상품");

        // 동적 필드 + 그룹
        const [fields, groups] = await Promise.all([
            db
                .select({
                    fieldKey: productFields.fieldKey,
                    fieldType: productFields.fieldType,
                    label: productFields.label,
                    placeholder: productFields.placeholder,
                    helpText: productFields.helpText,
                    isRequired: productFields.isRequired,
                    defaultValue: productFields.defaultValue,
                    optionsJson: productFields.optionsJson,
                    validationJson: productFields.validationJson,
                    conditionJson: productFields.conditionJson,
                    groupId: productFields.groupId,
                    sortOrder: productFields.sortOrder,
                })
                .from(productFields)
                .where(and(eq(productFields.productId, productId), eq(productFields.isActive, 1)))
                .orderBy(productFields.sortOrder),
            db
                .select({
                    id: productFieldGroups.id,
                    code: productFieldGroups.code,
                    name: productFieldGroups.name,
                    description: productFieldGroups.description,
                    isSystem: productFieldGroups.isSystem,
                    sortOrder: productFieldGroups.sortOrder,
                })
                .from(productFieldGroups)
                .where(eq(productFieldGroups.productId, productId))
                .orderBy(productFieldGroups.sortOrder),
        ]);

        // 회원별 단가 확인
        const cpp = await db
            .select({ customPrice: clientProductPrices.customPrice })
            .from(clientProductPrices)
            .where(and(eq(clientProductPrices.clientId, authResult.userId), eq(clientProductPrices.productId, productId)))
            .get();

        const finalPrice = cpp?.customPrice ?? dp.retailPrice ?? dp.salePrice;

        return ok({
            ...product,
            salePrice: finalPrice,
            fields,
            groups,
        });
    } catch (e) {
        console.error("GET /client/products/:id error:", e);
        return errors.internal();
    }
}
