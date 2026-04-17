import type { FieldCondition } from "@/lib/db/schema/products";

export type { FieldCondition };

/**
 * 현재 폼 값 맵(fieldKey → value)에 대해 조건 평가.
 *   - 조건 null/undefined → 항상 노출 (true)
 *   - JSON parse 실패 → 항상 노출 (fail-safe)
 */
export function evaluateCondition(
    conditionJson: string | null | undefined,
    values: Record<string, string | undefined>,
): boolean {
    if (!conditionJson) return true;
    let cond: FieldCondition;
    try {
        cond = JSON.parse(conditionJson) as FieldCondition;
    } catch { return true; }

    const actual = values[cond.field];
    switch (cond.op) {
        case "truthy": return !!(actual && actual.trim());
        case "falsy":  return !actual || !actual.trim();
        case "eq":     return actual === cond.value;
        case "ne":     return actual !== cond.value;
        case "in":
            if (!Array.isArray(cond.value)) return false;
            return actual !== undefined && cond.value.includes(actual);
        case "nin":
            if (!Array.isArray(cond.value)) return true;
            return actual === undefined || !cond.value.includes(actual);
        default:       return true;
    }
}

export function parseCondition(conditionJson: string | null | undefined): FieldCondition | null {
    if (!conditionJson) return null;
    try { return JSON.parse(conditionJson) as FieldCondition; } catch { return null; }
}
