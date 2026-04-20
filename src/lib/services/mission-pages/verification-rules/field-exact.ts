import { z } from "zod";
import type { VerificationRule } from "./types";

const configSchema = z.object({
    fieldKey: z.string().min(1).max(100),
    caseInsensitive: z.boolean().default(false),
    trim: z.boolean().default(true),
});

type Config = z.infer<typeof configSchema>;

function normalize(s: string, cfg: Config): string {
    let out = s;
    if (cfg.trim) out = out.trim();
    if (cfg.caseInsensitive) out = out.toLowerCase();
    return out;
}

/**
 * 주문 필드값과 참여자 입력이 **완전 일치** 하면 통과.
 * 예: place_tel (전화번호), place_addr (주소 한 줄) 등.
 */
export const fieldExactRule: VerificationRule<Config> = {
    code: "field_exact",
    label: "필드 완전 일치",
    description: "주문에 수집된 단일 필드값(전화번호·주소 등)과 참여자 입력이 정확히 일치하는지 검증",
    inputType: "text",
    configSchema,
    verify: async (config, input, orderData) => {
        const expected = orderData.fields[config.fieldKey];
        if (expected == null || expected === "") {
            return { ok: false, reason: `주문에 '${config.fieldKey}' 값이 없습니다` };
        }
        const user = input.answer ?? "";
        const match = normalize(user, config) === normalize(expected, config);
        return match ? { ok: true } : { ok: false, reason: "정답이 일치하지 않습니다" };
    },
};
