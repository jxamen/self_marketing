import { z } from "zod";
import type { VerificationRule } from "./types";

const tokenSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("literal"), value: z.string().min(1).max(200) }),
    z.object({ kind: z.literal("field"), key: z.string().min(1).max(100) }),
]);

const configSchema = z.object({
    tokens: z.array(tokenSchema).min(1).max(10),
    caseInsensitive: z.boolean().default(true),
});

type Config = z.infer<typeof configSchema>;

/**
 * 참여자가 입력한 URL 에 지정된 토큰들이 **모두 포함** 되면 통과.
 *  - literal: 고정 문자열 (예: "location", "filter=transportation")
 *  - field:   주문 필드값 (예: pid, place_name)
 * PHP 레거시 패턴: strstr(post_url, $pid) && strstr(post_url, "location") && strstr(post_url, "filter=transportation")
 */
export const urlContainsAllRule: VerificationRule<Config> = {
    code: "url_contains_all",
    label: "URL 다중 토큰 포함",
    description: "참여자 입력 URL 에 지정 토큰들(고정 문자 + 주문 필드값)이 모두 포함되면 통과",
    inputType: "url",
    configSchema,
    verify: async (config, input, orderData) => {
        const raw = input.answer ?? "";
        if (!raw) return { ok: false, reason: "URL 이 비어있습니다" };

        const target = config.caseInsensitive ? raw.toLowerCase() : raw;

        for (const token of config.tokens) {
            let needle: string;
            if (token.kind === "literal") {
                needle = token.value;
            } else {
                const v = orderData.fields[token.key];
                if (!v) return { ok: false, reason: `주문에 '${token.key}' 값이 없습니다` };
                needle = v;
            }
            const n = config.caseInsensitive ? needle.toLowerCase() : needle;
            if (!target.includes(n)) {
                return { ok: false, reason: `URL 에 '${needle}' 이(가) 포함되어 있지 않습니다` };
            }
        }
        return { ok: true };
    },
};
