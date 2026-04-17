import { eq, and, like, or, desc, count, ne } from "drizzle-orm";
import { distributors } from "@/lib/db/schema/distributors";
import { distributorProducts, products, productTypes, productSubTypes } from "@/lib/db/schema/products";
import { users, emailVerificationTokens } from "@/lib/db/schema/auth";
import type { Database } from "@/lib/db";
import type {
    DistributorListQuery,
    CreateDistributorInput,
    UpdateDistributorInput,
    SetDistributorProductInput,
} from "./distributor.types";
import { hashPassword } from "@/lib/utils/password";
import { sha256 } from "@/lib/utils/crypto";

type DistributorStatus = NonNullable<typeof distributors.$inferInsert["status"]>;

export class DistributorService {
    constructor(private db: Database) {}

    // ─── 총판 목록 ───

    async listDistributors(query: DistributorListQuery) {
        const { page, perPage, status, search } = query;
        const offset = (page - 1) * perPage;

        const conditions = [];
        if (status) conditions.push(eq(distributors.status, status as DistributorStatus));
        if (search) {
            conditions.push(
                or(
                    like(distributors.name, `%${search}%`),
                    like(distributors.domain, `%${search}%`),
                )!,
            );
        }

        const where = conditions.length > 0 ? and(...conditions) : undefined;

        const [rows, totalResult] = await Promise.all([
            this.db
                .select()
                .from(distributors)
                .where(where)
                .orderBy(desc(distributors.id))
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(distributors)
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

    // ─── 총판 상세 ───

    async getDistributorById(id: number) {
        const dist = await this.db
            .select()
            .from(distributors)
            .where(eq(distributors.id, id))
            .get();

        return dist ?? null;
    }

    // ─── 총판 생성 (+ ds_admin 계정 동시 생성) ───

    async createDistributor(input: CreateDistributorInput) {
        if (input.domain) {
            const existing = await this.db
                .select({ id: distributors.id })
                .from(distributors)
                .where(eq(distributors.domain, input.domain))
                .get();

            if (existing) {
                throw new DistributorError("DOMAIN_EXISTS", "이미 사용 중인 도메인입니다");
            }
        }

        // 관리자 이메일 중복 체크
        const existingUser = await this.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, input.adminEmail))
            .get();

        if (existingUser) {
            throw new DistributorError("EMAIL_EXISTS", "이미 사용 중인 이메일입니다");
        }

        // 총판 생성
        const distResult = await this.db
            .insert(distributors)
            .values({
                name: input.name,
                domain: input.domain ?? null,
                contactName: input.contactName ?? null,
                contactEmail: input.contactEmail ?? null,
                contactPhone: input.contactPhone ?? null,
                businessNumber: input.businessNumber ?? null,
            })
            .returning();

        const dist = distResult[0];

        // ds_admin 계정 생성 (초대 토큰 포함)
        const placeholderPassword = crypto.randomUUID();
        const passwordHash = await hashPassword(placeholderPassword);

        const userResult = await this.db
            .insert(users)
            .values({
                email: input.adminEmail,
                name: input.adminName,
                role: "ds_admin",
                passwordHash,
                status: "pending_verification",
                distributorId: dist.id,
            })
            .returning({ id: users.id, email: users.email });

        const adminUser = userResult[0];

        // 초대 토큰 생성 (72시간)
        const rawToken = crypto.randomUUID();
        const tokenHash = await sha256(rawToken);
        const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

        await this.db.insert(emailVerificationTokens).values({
            userId: adminUser.id,
            token: tokenHash,
            type: "invite",
            expiresAt,
        });

        return { ...dist, adminUserId: adminUser.id, adminEmail: adminUser.email, invitationToken: rawToken };
    }

    // ─── 총판 수정 ───

    async updateDistributor(id: number, input: UpdateDistributorInput) {
        const dist = await this.db
            .select({ id: distributors.id })
            .from(distributors)
            .where(eq(distributors.id, id))
            .get();

        if (!dist) {
            throw new DistributorError("NOT_FOUND", "총판을 찾을 수 없습니다");
        }

        if (input.domain) {
            const domainUsed = await this.db
                .select({ id: distributors.id })
                .from(distributors)
                .where(and(eq(distributors.domain, input.domain), ne(distributors.id, id)))
                .get();

            if (domainUsed) {
                throw new DistributorError("DOMAIN_EXISTS", "이미 사용 중인 도메인입니다");
            }
        }

        const result = await this.db
            .update(distributors)
            .set({
                ...input,
                updatedAt: new Date().toISOString(),
            })
            .where(eq(distributors.id, id))
            .returning();

        return result[0];
    }

    // ─── 총판 정지 ───

    async suspendDistributor(id: number) {
        const dist = await this.db
            .select({ id: distributors.id, status: distributors.status })
            .from(distributors)
            .where(eq(distributors.id, id))
            .get();

        if (!dist) {
            throw new DistributorError("NOT_FOUND", "총판을 찾을 수 없습니다");
        }

        if (dist.status === "suspended") {
            throw new DistributorError("ALREADY_SUSPENDED", "이미 정지된 총판입니다");
        }

        await this.db
            .update(distributors)
            .set({ status: "suspended", updatedAt: new Date().toISOString() })
            .where(eq(distributors.id, id));

        return { id };
    }

    // ─── 총판 상품 목록 ───

    async listDistributorProducts(distributorId: number) {
        return this.db
            .select({
                id: distributorProducts.id,
                distributorId: distributorProducts.distributorId,
                productId: distributorProducts.productId,
                salePrice: distributorProducts.salePrice,
                retailPrice: distributorProducts.retailPrice,
                isVisible: distributorProducts.isVisible,
                productTitle: products.title,
                productType: products.productType,
                productTypeName: productTypes.name,
                subTypeCode: products.subTypeCode,
                subTypeName: productSubTypes.name,
                baseCost: products.baseCost,
                minPrice: products.minPrice,
                productActive: products.isActive,
                createdAt: distributorProducts.createdAt,
                updatedAt: distributorProducts.updatedAt,
            })
            .from(distributorProducts)
            .leftJoin(products, eq(products.id, distributorProducts.productId))
            .leftJoin(productTypes, eq(productTypes.code, products.productType))
            .leftJoin(productSubTypes, and(eq(productSubTypes.productType, products.productType), eq(productSubTypes.code, products.subTypeCode)))
            .where(eq(distributorProducts.distributorId, distributorId))
            .orderBy(desc(distributorProducts.productId));
    }

    // ─── 총판 상품 단가 설정 ───

    async setDistributorProduct(distributorId: number, input: SetDistributorProductInput) {
        // 상품 존재 + minPrice 검증
        const product = await this.db
            .select({ id: products.id, minPrice: products.minPrice, title: products.title })
            .from(products)
            .where(eq(products.id, input.productId))
            .get();

        if (!product) {
            throw new DistributorError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        if (input.salePrice < product.minPrice) {
            throw new DistributorError(
                "PRICE_BELOW_MIN",
                `판매가는 최소 판매가(${product.minPrice.toLocaleString()}원) 이상이어야 합니다`,
            );
        }

        // upsert
        const existing = await this.db
            .select({ id: distributorProducts.id })
            .from(distributorProducts)
            .where(
                and(
                    eq(distributorProducts.distributorId, distributorId),
                    eq(distributorProducts.productId, input.productId),
                ),
            )
            .get();

        if (existing) {
            const result = await this.db
                .update(distributorProducts)
                .set({
                    salePrice: input.salePrice,
                    isVisible: input.isVisible,
                    updatedAt: new Date().toISOString(),
                })
                .where(eq(distributorProducts.id, existing.id))
                .returning();
            return result[0];
        }

        const result = await this.db
            .insert(distributorProducts)
            .values({
                distributorId,
                productId: input.productId,
                salePrice: input.salePrice,
                isVisible: input.isVisible,
            })
            .returning();

        return result[0];
    }

    // ─── 총판 상품 제거 ───

    async removeDistributorProduct(distributorId: number, productId: number) {
        const existing = await this.db
            .select({ id: distributorProducts.id })
            .from(distributorProducts)
            .where(
                and(
                    eq(distributorProducts.distributorId, distributorId),
                    eq(distributorProducts.productId, productId),
                ),
            )
            .get();

        if (!existing) {
            throw new DistributorError("NOT_FOUND", "총판 상품을 찾을 수 없습니다");
        }

        await this.db
            .delete(distributorProducts)
            .where(eq(distributorProducts.id, existing.id));

        return { id: existing.id };
    }
}

export class DistributorError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "DistributorError";
    }
}
