import { z } from "zod";
import { URL_ALIAS_SECTIONS } from "@/lib/db/schema/url-alias";
import { ALIAS_PATTERN, ALIAS_MAX_LENGTH, ALIAS_MIN_LENGTH } from "@/lib/services/url-alias/url-alias.constants";

export const upsertAliasSchema = z.object({
    section: z.enum(URL_ALIAS_SECTIONS),
    canonical: z.string()
        .min(1, "내부 경로를 입력하세요")
        .max(40)
        .regex(/^[a-z][a-z0-9_-]{0,39}$/, "내부 경로가 올바르지 않습니다"),
    alias: z.string()
        .min(ALIAS_MIN_LENGTH, `별칭은 ${ALIAS_MIN_LENGTH}자 이상이어야 합니다`)
        .max(ALIAS_MAX_LENGTH, `별칭은 ${ALIAS_MAX_LENGTH}자 이하여야 합니다`)
        .regex(ALIAS_PATTERN, "영문 소문자/숫자/하이픈(-)/언더스코어(_)만 사용 가능합니다"),
    isActive: z.boolean().optional(),
});

export const listAliasQuerySchema = z.object({
    section: z.enum(URL_ALIAS_SECTIONS).optional(),
});
