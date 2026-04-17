import { eq, and, desc, count, like, or, isNull, sql } from "drizzle-orm";
import { notices, faqs, type NoticeAudience } from "@/lib/db/schema/notices";
import type { Database } from "@/lib/db";

export class NoticeError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "NoticeError";
    }
}

export type NoticeListQuery = {
    page: number;
    perPage: number;
    audience: NoticeAudience;
    distributorId?: number | null;
    search?: string;
    publishedOnly?: boolean;
};

export type NoticeInput = {
    audience: NoticeAudience;
    distributorId?: number | null;
    title: string;
    content: string;
    isPinned?: boolean;
    isPublished?: boolean;
};

export type FaqInput = {
    audience: NoticeAudience;
    distributorId?: number | null;
    category?: string | null;
    question: string;
    answer: string;
    sortOrder?: number;
    isPublished?: boolean;
};

export class NoticeService {
    constructor(private db: Database) {}

    /** 공지 목록 — audience/distributor 스코프 필수 */
    async listNotices(query: NoticeListQuery) {
        const { page, perPage, audience, distributorId, search, publishedOnly } = query;
        const offset = (page - 1) * perPage;

        const conditions = [eq(notices.audience, audience)];
        if (audience === "client") {
            if (!distributorId) throw new NoticeError("SCOPE_REQUIRED", "distributorId가 필요합니다");
            conditions.push(eq(notices.distributorId, distributorId));
        } else {
            // distributor audience: distributorId is null
            conditions.push(isNull(notices.distributorId));
        }
        if (publishedOnly) conditions.push(eq(notices.isPublished, 1));
        if (search) {
            conditions.push(or(like(notices.title, `%${search}%`), like(notices.content, `%${search}%`))!);
        }

        const where = and(...conditions);

        const [rows, totalRow] = await Promise.all([
            this.db.select().from(notices).where(where)
                .orderBy(desc(notices.isPinned), desc(notices.createdAt))
                .limit(perPage).offset(offset),
            this.db.select({ cnt: count() }).from(notices).where(where).get(),
        ]);

        return { data: rows, total: totalRow?.cnt ?? 0, page, perPage };
    }

    async getNotice(id: number) {
        return this.db.select().from(notices).where(eq(notices.id, id)).get() ?? null;
    }

    async createNotice(input: NoticeInput, authorId: string) {
        if (input.audience === "client" && !input.distributorId) {
            throw new NoticeError("SCOPE_REQUIRED", "client 공지는 distributorId가 필요합니다");
        }
        const now = new Date().toISOString();
        const [row] = await this.db.insert(notices).values({
            audience: input.audience,
            distributorId: input.audience === "distributor" ? null : input.distributorId!,
            title: input.title,
            content: input.content,
            isPinned: input.isPinned ? 1 : 0,
            isPublished: input.isPublished === false ? 0 : 1,
            publishedAt: input.isPublished === false ? null : now,
            authorId,
            createdAt: now,
            updatedAt: now,
        }).returning();
        return row;
    }

    async updateNotice(id: number, input: Partial<NoticeInput>) {
        const existing = await this.getNotice(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "공지를 찾을 수 없습니다");

        const now = new Date().toISOString();
        const patch: Record<string, unknown> = { updatedAt: now };
        if (input.title !== undefined) patch.title = input.title;
        if (input.content !== undefined) patch.content = input.content;
        if (input.isPinned !== undefined) patch.isPinned = input.isPinned ? 1 : 0;
        if (input.isPublished !== undefined) {
            patch.isPublished = input.isPublished ? 1 : 0;
            if (input.isPublished && !existing.publishedAt) patch.publishedAt = now;
        }

        const [row] = await this.db.update(notices).set(patch).where(eq(notices.id, id)).returning();
        return row;
    }

    async deleteNotice(id: number) {
        const existing = await this.getNotice(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "공지를 찾을 수 없습니다");
        await this.db.delete(notices).where(eq(notices.id, id));
    }

    /** 총판 스코프 검증 (총판 어드민이 자기 공지만 편집하도록) */
    async assertOwnedByDistributor(id: number, distributorId: number) {
        const existing = await this.getNotice(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "공지를 찾을 수 없습니다");
        if (existing.audience !== "client" || existing.distributorId !== distributorId) {
            throw new NoticeError("FORBIDDEN", "접근 권한이 없습니다");
        }
    }

    /** 본사 공지를 총판 자기 클라이언트용 공지로 복제 */
    async copyFromHq(sourceId: number, distributorId: number, authorId: string) {
        const source = await this.getNotice(sourceId);
        if (!source || source.audience !== "distributor") {
            throw new NoticeError("NOT_FOUND", "복사할 공지를 찾을 수 없습니다");
        }
        return this.createNotice({
            audience: "client",
            distributorId,
            title: source.title,
            content: source.content,
            isPinned: !!source.isPinned,
            isPublished: false, // 복사 직후엔 미발행 상태로 편집 유도
        }, authorId);
    }
}

export class FaqService {
    constructor(private db: Database) {}

    async listFaqs(query: { audience: NoticeAudience; distributorId?: number | null; publishedOnly?: boolean; search?: string }) {
        const { audience, distributorId, publishedOnly, search } = query;
        const conditions = [eq(faqs.audience, audience)];
        if (audience === "client") {
            if (!distributorId) throw new NoticeError("SCOPE_REQUIRED", "distributorId가 필요합니다");
            conditions.push(eq(faqs.distributorId, distributorId));
        } else {
            conditions.push(isNull(faqs.distributorId));
        }
        if (publishedOnly) conditions.push(eq(faqs.isPublished, 1));
        if (search) {
            conditions.push(or(like(faqs.question, `%${search}%`), like(faqs.answer, `%${search}%`))!);
        }

        return this.db.select().from(faqs)
            .where(and(...conditions))
            .orderBy(faqs.sortOrder, sql`${faqs.id} DESC`);
    }

    async getFaq(id: number) {
        return this.db.select().from(faqs).where(eq(faqs.id, id)).get() ?? null;
    }

    async createFaq(input: FaqInput) {
        if (input.audience === "client" && !input.distributorId) {
            throw new NoticeError("SCOPE_REQUIRED", "client FAQ는 distributorId가 필요합니다");
        }
        const now = new Date().toISOString();
        const [row] = await this.db.insert(faqs).values({
            audience: input.audience,
            distributorId: input.audience === "distributor" ? null : input.distributorId!,
            category: input.category ?? null,
            question: input.question,
            answer: input.answer,
            sortOrder: input.sortOrder ?? 0,
            isPublished: input.isPublished === false ? 0 : 1,
            createdAt: now,
            updatedAt: now,
        }).returning();
        return row;
    }

    async updateFaq(id: number, input: Partial<FaqInput>) {
        const existing = await this.getFaq(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "FAQ를 찾을 수 없습니다");
        const now = new Date().toISOString();
        const patch: Record<string, unknown> = { updatedAt: now };
        if (input.category !== undefined) patch.category = input.category;
        if (input.question !== undefined) patch.question = input.question;
        if (input.answer !== undefined) patch.answer = input.answer;
        if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
        if (input.isPublished !== undefined) patch.isPublished = input.isPublished ? 1 : 0;
        const [row] = await this.db.update(faqs).set(patch).where(eq(faqs.id, id)).returning();
        return row;
    }

    async deleteFaq(id: number) {
        const existing = await this.getFaq(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "FAQ를 찾을 수 없습니다");
        await this.db.delete(faqs).where(eq(faqs.id, id));
    }

    async assertOwnedByDistributor(id: number, distributorId: number) {
        const existing = await this.getFaq(id);
        if (!existing) throw new NoticeError("NOT_FOUND", "FAQ를 찾을 수 없습니다");
        if (existing.audience !== "client" || existing.distributorId !== distributorId) {
            throw new NoticeError("FORBIDDEN", "접근 권한이 없습니다");
        }
    }

    /** 본사 FAQ 샘플을 총판 자기 클라이언트용 FAQ 로 복제 */
    async copyFromHq(sourceId: number, distributorId: number) {
        const source = await this.getFaq(sourceId);
        if (!source || source.audience !== "distributor") {
            throw new NoticeError("NOT_FOUND", "복사할 FAQ를 찾을 수 없습니다");
        }
        return this.createFaq({
            audience: "client",
            distributorId,
            category: source.category,
            question: source.question,
            answer: source.answer,
            sortOrder: source.sortOrder,
            isPublished: false, // 복사 직후엔 미발행 상태로 편집 유도
        });
    }
}
