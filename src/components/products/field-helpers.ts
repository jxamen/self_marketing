import type { FieldItem } from "./FieldBuilder";

export type ConditionOp = "eq" | "ne" | "in" | "nin" | "truthy" | "falsy";
export type ParsedCondition = { field: string; op: ConditionOp; value: string };

const CONDITION_OPS: ReadonlySet<ConditionOp> = new Set(["eq", "ne", "in", "nin", "truthy", "falsy"]);

function coerceOp(raw: unknown): ConditionOp {
    return typeof raw === "string" && CONDITION_OPS.has(raw as ConditionOp) ? raw as ConditionOp : "eq";
}

export function parseCond(json: string): ParsedCondition {
    if (!json) return { field: "", op: "eq", value: "" };
    try {
        const c = JSON.parse(json) as { field?: string; op?: string; value?: string | string[] };
        return { field: c.field ?? "", op: coerceOp(c.op), value: Array.isArray(c.value) ? c.value.join(",") : (c.value ?? "") };
    } catch { return { field: "", op: "eq", value: "" }; }
}

export function stringifyCond(c: ParsedCondition): string {
    if (!c.field.trim()) return "";
    const v = c.op === "in" || c.op === "nin"
        ? c.value.split(",").map((s) => s.trim()).filter(Boolean)
        : c.value;
    if (c.op === "truthy" || c.op === "falsy") {
        return JSON.stringify({ field: c.field.trim(), op: c.op });
    }
    return JSON.stringify({ field: c.field.trim(), op: c.op, value: v });
}

// 옵션 저장 포맷: 단순 문자열 배열 ["방문", "상품", ...]. value 는 label 과 동일.
export function parseOptionsValue(raw: string): string[] {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
                // 편집 UI 용 — 빈 행도 그대로 보존 (사용자가 추가 후 입력 중일 수 있음)
                return parsed.map((o) => {
                    if (typeof o === "string") return o;
                    if (o && typeof o === "object") {
                        const lb = (o as { label?: unknown }).label;
                        const vl = (o as { value?: unknown }).value;
                        return String(lb ?? vl ?? "");
                    }
                    return "";
                });
            }
        } catch { /* fall through */ }
    }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
}

export function stringifyOptions(labels: string[]): string {
    if (labels.length === 0) return "";
    return JSON.stringify(labels.map((s) => s.trim()));
}

export function createEmptyField(sortOrder: number, groupCode: string = "basic"): FieldItem {
    return {
        fieldKey: "",
        fieldType: "TEXT",
        label: "",
        placeholder: "",
        helpText: "",
        isRequired: 1,
        defaultValue: "",
        optionsJson: "",
        validationJson: "",
        conditionJson: "",
        groupCode,
        sortOrder,
    };
}

// 라벨을 그대로 쓰되 공백만 _ 치환, 비어있으면 field_{idx+1}
export function autoFieldKey(label: string, idx: number): string {
    const trimmed = label.trim().replace(/\s+/g, "_");
    return trimmed || `field_${idx + 1}`;
}

export const FIELD_TYPE_LABELS: Record<string, string> = {
    TEXT: "텍스트",
    TEXTAREA: "장문 텍스트",
    URL: "URL",
    NUMBER: "숫자",
    SELECT: "드롭다운",
    MULTI_SELECT: "다중 선택",
    TOGGLE: "토글 (ON/OFF)",
    DATE: "날짜",
    FILE: "파일 업로드",
    IMAGE: "이미지 업로드",
    ADDRESS: "주소 (카카오맵)",
    MISSION_OPTIONS: "미션 옵션 (체험단 아이콘)",
    TAGS: "태그 (엔터로 추가)",
};
