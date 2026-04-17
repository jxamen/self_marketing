import type { UrlAliasSection } from "@/lib/db/schema/url-alias";

export type { UrlAliasSection };

/**
 * 별칭 맵
 *   section별로 canonical↔alias 양방향 해시맵
 *   - forward[canonical] = alias  (링크 생성 시 사용)
 *   - reverse[alias]     = canonical  (proxy rewrite 시 사용)
 */
export type SectionAliasMap = {
    forward: Record<string, string>;
    reverse: Record<string, string>;
};

export type AliasMap = {
    [section in UrlAliasSection]?: SectionAliasMap;
};

export type UpsertAliasInput = {
    distributorId: number;
    section: UrlAliasSection;
    canonical: string;
    alias: string;
    isActive?: boolean;
    actorId?: number;
};
