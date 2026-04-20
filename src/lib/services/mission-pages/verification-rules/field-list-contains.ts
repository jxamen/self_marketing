import { z } from "zod";
import type { VerificationRule } from "./types";

const configSchema = z.object({
    /**
     * 매칭 대상 리스트 필드들. 여러 카테고리 선택 시 union 으로 검사
     * (예: nearby_hobby/cafe/tourist/park 모두 선택 → 어떤 카테고리 명소를 입력해도 통과).
     * 미션 페이지가 카테고리를 랜덤 로테이션하면 클라이언트는 무엇이 표시됐는지 따로
     * 서버에 보내지 않고, 서버는 선택된 리스트들 전체 union 에서 매칭 확인.
     */
    fieldKeys: z.array(z.string().min(1).max(100)).min(1).max(10),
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
 * 주문의 리스트 필드(1개 이상) 중 어느 하나의 항목에라도 참여자 입력이 매칭되면 통과.
 * 예: parking_lots (주차장 단일), nearby_hobby/cafe/tourist/park (명소 4 카테고리 union).
 */
export const fieldListContainsRule: VerificationRule<Config> = {
    code: "field_list_contains",
    label: "리스트 항목 매칭",
    description: "주문에 수집된 리스트 필드 중 어느 항목에라도 매칭되면 통과. 여러 필드(카테고리) 선택 가능",
    inputType: "text",
    configSchema,
    verify: async (config, input, orderData) => {
        const user = normalize(input.answer ?? "", config);
        if (!user) return { ok: false, reason: "답변이 비어있습니다" };

        const missing: string[] = [];
        for (const key of config.fieldKeys) {
            const list = orderData.lists[key];
            if (!list || list.length === 0) { missing.push(key); continue; }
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
        }

        if (missing.length === config.fieldKeys.length) {
            return { ok: false, reason: `주문에 수집된 리스트(${missing.join(", ")})가 비어있습니다` };
        }
        return { ok: false, reason: "일치하는 항목이 없습니다" };
    },
};
