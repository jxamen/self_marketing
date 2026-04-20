import { z } from "zod";
import type { VerificationRule } from "./types";

const configSchema = z.object({
    fieldKey: z.string().min(1).max(100),
    caseInsensitive: z.boolean().default(true),
    trim: z.boolean().default(true),
    /**
     * substring: 리스트 항목에 입력이 부분 문자열로 포함되면 통과 (기본)
     * exact:     리스트 항목 중 하나와 완전 일치해야 통과
     */
    matchMode: z.enum(["substring", "exact"]).default("substring"),
});

type Config = z.infer<typeof configSchema>;

function normalize(s: string, cfg: Config): string {
    let out = s;
    if (cfg.trim) out = out.trim();
    if (cfg.caseInsensitive) out = out.toLowerCase();
    return out;
}

/**
 * 주문의 리스트 필드 항목 중 하나에 참여자 입력이 매칭되면 통과.
 * 예: parking_lots (주차장 목록), nearby_places (주변 명소).
 * 리스트는 order_field_values.field_value 에 JSON 배열 문자열로 저장 가정.
 */
export const fieldListContainsRule: VerificationRule<Config> = {
    code: "field_list_contains",
    label: "리스트 항목 매칭",
    description: "주문에 수집된 리스트 필드(주차장·명소 등) 중 하나에 참여자 입력이 매칭되면 통과",
    inputType: "text",
    configSchema,
    verify: async (config, input, orderData) => {
        const list = orderData.lists[config.fieldKey];
        if (!list || list.length === 0) {
            return { ok: false, reason: `주문에 '${config.fieldKey}' 리스트가 비어있습니다` };
        }
        const user = normalize(input.answer ?? "", config);
        if (!user) return { ok: false, reason: "답변이 비어있습니다" };

        for (const item of list) {
            const it = normalize(item, config);
            if (!it) continue;
            if (config.matchMode === "exact") {
                if (it === user) return { ok: true };
            } else {
                // substring: 리스트 항목 안에 사용자 입력이 포함되거나, 사용자 입력 안에 리스트 항목이 포함
                if (it.includes(user) || user.includes(it)) return { ok: true };
            }
        }
        return { ok: false, reason: "일치하는 항목이 없습니다" };
    },
};
