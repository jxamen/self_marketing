import { eq, and } from "drizzle-orm";
import { distributorUrlAliases, URL_ALIAS_SECTIONS } from "@/lib/db/schema/url-alias";
import type { Database } from "@/lib/db";
import type { AliasMap, SectionAliasMap, UrlAliasSection, UpsertAliasInput } from "./url-alias.types";
import {
    ALIAS_PATTERN, ALIASABLE_CANONICALS, RESERVED_ALIASES,
    ALIAS_MIN_LENGTH, ALIAS_MAX_LENGTH, HTML_DANGER_PATTERN,
} from "./url-alias.constants";

export class UrlAliasError extends Error {
    constructor(public code: string, message: string) {
        super(message);
        this.name = "UrlAliasError";
    }
}

export class UrlAliasService {
    constructor(private db: Database) {}

    // ─── CRUD ───

    async listAliases(distributorId: number, section?: UrlAliasSection) {
        const conditions = [eq(distributorUrlAliases.distributorId, distributorId)];
        if (section) conditions.push(eq(distributorUrlAliases.section, section));
        return this.db
            .select()
            .from(distributorUrlAliases)
            .where(and(...conditions))
            .all();
    }

    async getAliasById(id: number) {
        return this.db
            .select()
            .from(distributorUrlAliases)
            .where(eq(distributorUrlAliases.id, id))
            .get();
    }

    async upsertAlias(input: UpsertAliasInput) {
        this.validateAlias(input.canonical, input.alias, input.section);

        // 동일 (distributorId, section, canonical) 이 있으면 UPDATE, 없으면 INSERT
        const existing = await this.db
            .select()
            .from(distributorUrlAliases)
            .where(and(
                eq(distributorUrlAliases.distributorId, input.distributorId),
                eq(distributorUrlAliases.section, input.section),
                eq(distributorUrlAliases.canonical, input.canonical),
            ))
            .get();

        if (existing) {
            await this.db
                .update(distributorUrlAliases)
                .set({
                    alias: input.alias,
                    isActive: input.isActive === false ? 0 : 1,
                    updatedBy: input.actorId ?? null,
                    updatedAt: new Date().toISOString(),
                })
                .where(eq(distributorUrlAliases.id, existing.id))
                .run();
            return this.getAliasById(existing.id);
        }

        const result = await this.db
            .insert(distributorUrlAliases)
            .values({
                distributorId: input.distributorId,
                section: input.section,
                canonical: input.canonical,
                alias: input.alias,
                isActive: input.isActive === false ? 0 : 1,
                createdBy: input.actorId ?? null,
                updatedBy: input.actorId ?? null,
            })
            .returning()
            .get();
        return result;
    }

    async deleteAlias(id: number) {
        await this.db.delete(distributorUrlAliases).where(eq(distributorUrlAliases.id, id)).run();
    }

    // ─── 맵 조회 ───

    /**
     * 총판의 전체 별칭 맵 조회 (section별 forward/reverse)
     * KV 캐싱은 상위 호출부 (proxy.ts, layout)에서 처리
     */
    async getAliasMap(distributorId: number): Promise<AliasMap> {
        const rows = await this.db
            .select()
            .from(distributorUrlAliases)
            .where(and(
                eq(distributorUrlAliases.distributorId, distributorId),
                eq(distributorUrlAliases.isActive, 1),
            ))
            .all();

        const map: AliasMap = {};
        for (const row of rows) {
            const section = row.section as UrlAliasSection;
            if (!URL_ALIAS_SECTIONS.includes(section)) continue;
            if (!map[section]) {
                map[section] = { forward: {}, reverse: {} } satisfies SectionAliasMap;
            }
            map[section]!.forward[row.canonical] = row.alias;
            map[section]!.reverse[row.alias] = row.canonical;
        }
        return map;
    }

    // ─── 검증 ───

    validateAlias(canonical: string, alias: string, section: UrlAliasSection) {
        // 총판 섹션은 별칭 설정 대상이 아님 (본사 직접 운영 도메인)
        if (section !== "client") {
            throw new UrlAliasError("SECTION_NOT_SUPPORTED", "현재 클라이언트 경로만 별칭 설정이 가능합니다");
        }

        // 1차: 타입/길이
        if (typeof alias !== "string") {
            throw new UrlAliasError("INVALID_ALIAS", "별칭은 문자열이어야 합니다");
        }
        const trimmed = alias;  // 공백은 아래 패턴에서 자동 차단되므로 별도 trim 없음
        if (trimmed.length < ALIAS_MIN_LENGTH || trimmed.length > ALIAS_MAX_LENGTH) {
            throw new UrlAliasError("INVALID_ALIAS", `별칭은 ${ALIAS_MIN_LENGTH}~${ALIAS_MAX_LENGTH}자여야 합니다`);
        }

        // 2차: HTML/특수문자 직접 감지 (더 명확한 에러 메시지)
        if (HTML_DANGER_PATTERN.test(trimmed)) {
            throw new UrlAliasError("INVALID_ALIAS", "HTML 태그나 특수문자는 사용할 수 없습니다");
        }

        // 3차: 엄격 패턴 (영문 소문자·숫자·하이픈·언더스코어, 영문자 시작, 연속 기호 금지)
        if (!ALIAS_PATTERN.test(trimmed)) {
            throw new UrlAliasError(
                "INVALID_ALIAS",
                "별칭은 영문 소문자로 시작해 영문/숫자/하이픈(-)/언더스코어(_)만 사용하며 연속 기호는 불가합니다"
            );
        }

        // 4차: 예약어
        if (RESERVED_ALIASES.has(trimmed)) {
            throw new UrlAliasError("RESERVED_ALIAS", `"${trimmed}"는 예약어라 사용할 수 없습니다`);
        }

        // 5차: canonical 허용 목록
        const allowed = ALIASABLE_CANONICALS[section];
        if (!allowed.includes(canonical)) {
            throw new UrlAliasError("CANONICAL_NOT_ALIASABLE", `"${canonical}"은 별칭 설정 대상이 아닙니다`);
        }
    }
}
