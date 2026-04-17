import { asc, eq } from "drizzle-orm";
import { missionEntryMethods, type MissionEntryMethod, type StartMethodRatio } from "@/lib/db/schema/mission-entry-methods";
import type { Database } from "@/lib/db";

type CreateInput = {
    code: string;
    label: string;
    description?: string | null;
    schemeTemplate?: string | null;
    fallbackUrlTemplate: string;
    targetUrlTemplate?: string | null;
    sortOrder?: number;
    isActive?: number;
    defaultWeight?: number;
};

type UpdateInput = Partial<Omit<CreateInput, "code">> & { code?: string };

export class MissionEntryMethodService {
    constructor(private db: Database) {}

    async list(activeOnly = false): Promise<MissionEntryMethod[]> {
        const where = activeOnly ? eq(missionEntryMethods.isActive, 1) : undefined;
        return this.db.select().from(missionEntryMethods).where(where)
            .orderBy(asc(missionEntryMethods.sortOrder), asc(missionEntryMethods.id));
    }

    async getByCode(code: string): Promise<MissionEntryMethod | null> {
        return (await this.db.select().from(missionEntryMethods).where(eq(missionEntryMethods.code, code)).get()) ?? null;
    }

    async create(input: CreateInput): Promise<MissionEntryMethod> {
        const existing = await this.getByCode(input.code);
        if (existing) throw new EntryMethodError("DUPLICATE_CODE", "이미 존재하는 코드입니다");
        const [row] = await this.db.insert(missionEntryMethods).values({
            code: input.code,
            label: input.label,
            description: input.description ?? null,
            schemeTemplate: input.schemeTemplate ?? null,
            fallbackUrlTemplate: input.fallbackUrlTemplate,
            targetUrlTemplate: input.targetUrlTemplate ?? null,
            sortOrder: input.sortOrder ?? 0,
            isActive: input.isActive ?? 1,
            defaultWeight: input.defaultWeight ?? 0,
        }).returning();
        return row;
    }

    async update(id: number, input: UpdateInput): Promise<MissionEntryMethod> {
        const cur = await this.db.select().from(missionEntryMethods).where(eq(missionEntryMethods.id, id)).get();
        if (!cur) throw new EntryMethodError("NOT_FOUND", "엔트리 방식을 찾을 수 없습니다");

        if (input.code && input.code !== cur.code) {
            const dup = await this.getByCode(input.code);
            if (dup) throw new EntryMethodError("DUPLICATE_CODE", "이미 존재하는 코드입니다");
        }

        const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
        if (input.code !== undefined) patch.code = input.code;
        if (input.label !== undefined) patch.label = input.label;
        if (input.description !== undefined) patch.description = input.description;
        if (input.schemeTemplate !== undefined) patch.schemeTemplate = input.schemeTemplate;
        if (input.fallbackUrlTemplate !== undefined) patch.fallbackUrlTemplate = input.fallbackUrlTemplate;
        if (input.targetUrlTemplate !== undefined) patch.targetUrlTemplate = input.targetUrlTemplate;
        if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
        if (input.isActive !== undefined) patch.isActive = input.isActive;
        if (input.defaultWeight !== undefined) patch.defaultWeight = input.defaultWeight;

        const [row] = await this.db.update(missionEntryMethods).set(patch).where(eq(missionEntryMethods.id, id)).returning();
        return row;
    }

    async remove(id: number): Promise<{ id: number }> {
        const cur = await this.db.select().from(missionEntryMethods).where(eq(missionEntryMethods.id, id)).get();
        if (!cur) throw new EntryMethodError("NOT_FOUND", "엔트리 방식을 찾을 수 없습니다");
        if (cur.isSystem === 1) throw new EntryMethodError("SYSTEM_PROTECTED", "시스템 기본 방식은 삭제할 수 없습니다 (비활성화만 가능)");
        await this.db.delete(missionEntryMethods).where(eq(missionEntryMethods.id, id));
        return { id };
    }

    /** 비율 검증 — 합계 100, 존재하는 code, weight 1~100 */
    async validateRatios(ratios: StartMethodRatio[]): Promise<void> {
        if (ratios.length === 0) return; // 빈 배열은 null 과 동등 (기본 방식 사용)
        const sum = ratios.reduce((acc, r) => acc + r.weight, 0);
        if (sum !== 100) throw new EntryMethodError("INVALID_WEIGHT_SUM", `가중치 합계는 100이어야 합니다 (현재 ${sum})`);
        const codes = ratios.map((r) => r.methodCode);
        const unique = new Set(codes);
        if (unique.size !== codes.length) throw new EntryMethodError("DUPLICATE_METHOD", "중복된 엔트리 방식 코드가 있습니다");
        for (const r of ratios) {
            if (r.weight < 1 || r.weight > 100) throw new EntryMethodError("INVALID_WEIGHT", `가중치는 1~100 사이여야 합니다 (${r.methodCode}: ${r.weight})`);
            const method = await this.getByCode(r.methodCode);
            if (!method) throw new EntryMethodError("METHOD_NOT_FOUND", `존재하지 않는 방식: ${r.methodCode}`);
            if (method.isActive === 0) throw new EntryMethodError("METHOD_INACTIVE", `비활성화된 방식: ${r.methodCode}`);
        }
    }
}

export class EntryMethodError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "EntryMethodError";
    }
}
