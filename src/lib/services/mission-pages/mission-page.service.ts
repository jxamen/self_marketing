import { and, asc, desc, eq, like, count } from "drizzle-orm";
import { missionPages, missionPageTemplates, missionPageThemes, missionPageVersions } from "@/lib/db/schema/mission-pages";
import type { Database } from "@/lib/db";
import type { VerificationInput } from "@/lib/validators/mission-page.validator";

export type StartMethodRatio = {
    methodCode: string;
    weight: number;
    fallbackUrl?: string | null;
};

type CreateInput = {
    productId?: number | null;
    templateCode: string;
    themeCode: string;
    title: string;
    slots?: Record<string, unknown>;
    themeOverride?: Record<string, unknown> | null;
    startMethodRatios?: StartMethodRatio[] | null;
    verification?: VerificationInput | null;
};

type UpdateInput = {
    productId?: number | null;
    themeCode?: string;
    title?: string;
    slots?: Record<string, unknown>;
    themeOverride?: Record<string, unknown> | null;
    startMethodRatios?: StartMethodRatio[] | null;
    verification?: VerificationInput | null;
};

type ListQuery = {
    page: number; perPage: number;
    missionType?: "QUIZ" | "CAPTURE_VERIFY";
    status?: "draft" | "published" | "archived";
    productId?: number;
    search?: string;
};

export class MissionPageService {
    constructor(private db: Database) {}

    // ─── 템플릿 ───
    async listTemplates(missionType?: "QUIZ" | "CAPTURE_VERIFY") {
        const conds = [eq(missionPageTemplates.isActive, 1)];
        if (missionType) conds.push(eq(missionPageTemplates.missionType, missionType));
        return this.db.select().from(missionPageTemplates).where(and(...conds))
            .orderBy(asc(missionPageTemplates.sortOrder), asc(missionPageTemplates.id));
    }

    async getTemplateByCode(code: string) {
        return (await this.db.select().from(missionPageTemplates).where(eq(missionPageTemplates.code, code)).get()) ?? null;
    }

    // ─── 테마 ───
    async listThemes(missionType?: "QUIZ" | "CAPTURE_VERIFY") {
        const rows = await this.db.select().from(missionPageThemes)
            .where(eq(missionPageThemes.isActive, 1))
            .orderBy(asc(missionPageThemes.sortOrder), asc(missionPageThemes.id));
        if (!missionType) return rows;
        return rows.filter((t) => {
            try {
                const types = JSON.parse(t.supportedMissionTypesJson) as string[];
                return types.includes(missionType);
            } catch { return true; }
        });
    }

    // ─── 페이지 목록/상세 ───
    async list(q: ListQuery) {
        const offset = (q.page - 1) * q.perPage;
        const conds = [];
        if (q.missionType) conds.push(eq(missionPages.missionType, q.missionType));
        if (q.status) conds.push(eq(missionPages.status, q.status));
        if (q.productId) conds.push(eq(missionPages.productId, q.productId));
        if (q.search) conds.push(like(missionPages.title, `%${q.search}%`));
        const where = conds.length > 0 ? and(...conds) : undefined;

        const [rows, total] = await Promise.all([
            this.db.select().from(missionPages).where(where)
                .orderBy(desc(missionPages.id)).limit(q.perPage).offset(offset),
            this.db.select({ cnt: count() }).from(missionPages).where(where).get(),
        ]);
        return { data: rows, total: total?.cnt ?? 0, page: q.page, perPage: q.perPage };
    }

    async getById(id: number) {
        const page = await this.db.select().from(missionPages).where(eq(missionPages.id, id)).get();
        if (!page) return null;
        const template = await this.getTemplateByCode(page.templateCode);
        const theme = await this.db.select().from(missionPageThemes).where(eq(missionPageThemes.code, page.themeCode)).get();
        return { ...page, template, theme: theme ?? null };
    }

    async create(input: CreateInput, createdBy?: number) {
        const template = await this.getTemplateByCode(input.templateCode);
        if (!template) throw new MissionPageError("TEMPLATE_NOT_FOUND", "템플릿을 찾을 수 없습니다");

        const theme = await this.db.select({ id: missionPageThemes.id }).from(missionPageThemes)
            .where(eq(missionPageThemes.code, input.themeCode)).get();
        if (!theme) throw new MissionPageError("THEME_NOT_FOUND", "테마를 찾을 수 없습니다");

        const result = await this.db.insert(missionPages).values({
            productId: input.productId ?? null,
            templateCode: input.templateCode,
            themeCode: input.themeCode,
            missionType: template.missionType,
            title: input.title,
            slotsJson: JSON.stringify(input.slots ?? {}),
            themeOverrideJson: input.themeOverride ? JSON.stringify(input.themeOverride) : null,
            startMethodRatios: input.startMethodRatios && input.startMethodRatios.length > 0
                ? JSON.stringify(input.startMethodRatios) : null,
            verificationRuleCode: input.verification?.code ?? null,
            verificationConfigJson: input.verification ? JSON.stringify(input.verification.config ?? {}) : null,
            createdBy: createdBy ?? null,
        }).returning();
        return result[0];
    }

    async update(id: number, input: UpdateInput, updatedBy?: number) {
        const page = await this.db.select().from(missionPages).where(eq(missionPages.id, id)).get();
        if (!page) throw new MissionPageError("NOT_FOUND", "페이지를 찾을 수 없습니다");

        if (input.themeCode && input.themeCode !== page.themeCode) {
            const theme = await this.db.select({ id: missionPageThemes.id }).from(missionPageThemes)
                .where(eq(missionPageThemes.code, input.themeCode)).get();
            if (!theme) throw new MissionPageError("THEME_NOT_FOUND", "테마를 찾을 수 없습니다");
        }

        const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
        if (input.productId !== undefined) patch.productId = input.productId;
        if (input.themeCode) patch.themeCode = input.themeCode;
        if (input.title) patch.title = input.title;
        if (input.slots) patch.slotsJson = JSON.stringify(input.slots);
        if (input.themeOverride !== undefined) {
            patch.themeOverrideJson = input.themeOverride ? JSON.stringify(input.themeOverride) : null;
        }
        if (input.startMethodRatios !== undefined) {
            patch.startMethodRatios = input.startMethodRatios && input.startMethodRatios.length > 0
                ? JSON.stringify(input.startMethodRatios) : null;
        }
        if (input.verification !== undefined) {
            patch.verificationRuleCode = input.verification?.code ?? null;
            patch.verificationConfigJson = input.verification ? JSON.stringify(input.verification.config ?? {}) : null;
        }
        if (updatedBy) patch.updatedBy = updatedBy;

        const result = await this.db.update(missionPages).set(patch).where(eq(missionPages.id, id)).returning();
        return result[0];
    }

    async publish(id: number, publishedBy?: number) {
        const page = await this.db.select().from(missionPages).where(eq(missionPages.id, id)).get();
        if (!page) throw new MissionPageError("NOT_FOUND", "페이지를 찾을 수 없습니다");

        const nextVersion = page.currentVersion + 1;
        const now = new Date().toISOString();

        await this.db.insert(missionPageVersions).values({
            pageId: id,
            versionNo: nextVersion,
            templateCode: page.templateCode,
            themeCode: page.themeCode,
            missionType: page.missionType,
            title: page.title,
            slotsJson: page.slotsJson,
            themeOverrideJson: page.themeOverrideJson,
            publishedBy: publishedBy ?? null,
        });

        await this.db.update(missionPages).set({
            status: "published",
            currentVersion: nextVersion,
            publishedAt: now,
            updatedAt: now,
        }).where(eq(missionPages.id, id));

        return { id, version: nextVersion };
    }

    async rollback(id: number, versionNo: number, publishedBy?: number) {
        const snapshot = await this.db.select().from(missionPageVersions)
            .where(and(eq(missionPageVersions.pageId, id), eq(missionPageVersions.versionNo, versionNo))).get();
        if (!snapshot) throw new MissionPageError("VERSION_NOT_FOUND", "해당 버전을 찾을 수 없습니다");

        await this.db.update(missionPages).set({
            templateCode: snapshot.templateCode,
            themeCode: snapshot.themeCode,
            title: snapshot.title,
            slotsJson: snapshot.slotsJson,
            themeOverrideJson: snapshot.themeOverrideJson,
            updatedAt: new Date().toISOString(),
        }).where(eq(missionPages.id, id));

        return this.publish(id, publishedBy);
    }

    async listVersions(pageId: number) {
        return this.db.select().from(missionPageVersions)
            .where(eq(missionPageVersions.pageId, pageId))
            .orderBy(desc(missionPageVersions.versionNo));
    }

    async remove(id: number) {
        const page = await this.db.select({ id: missionPages.id }).from(missionPages).where(eq(missionPages.id, id)).get();
        if (!page) throw new MissionPageError("NOT_FOUND", "페이지를 찾을 수 없습니다");
        await this.db.delete(missionPages).where(eq(missionPages.id, id));
        return { id };
    }
}

export class MissionPageError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "MissionPageError";
    }
}
