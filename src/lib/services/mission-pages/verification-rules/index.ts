import type { VerificationRule, VerifyInput, OrderVerificationData, VerifyResult } from "./types";
import { fieldExactRule } from "./field-exact";
import { fieldListContainsRule } from "./field-list-contains";
import { urlContainsAllRule } from "./url-contains-all";
import { imageUploadRule } from "./image-upload";

export type { VerificationRule, VerifyInput, OrderVerificationData, VerifyResult, InputType } from "./types";

/** 규칙 레지스트리 — 신규 규칙 추가 시 이 배열에만 push */
const RULES: VerificationRule<unknown>[] = [
    fieldExactRule as VerificationRule<unknown>,
    fieldListContainsRule as VerificationRule<unknown>,
    urlContainsAllRule as VerificationRule<unknown>,
    imageUploadRule as VerificationRule<unknown>,
];

const BY_CODE: Map<string, VerificationRule<unknown>> = new Map(RULES.map((r) => [r.code, r]));

export function listVerificationRules(): Array<{ code: string; label: string; description: string; inputType: string }> {
    return RULES.map((r) => ({ code: r.code, label: r.label, description: r.description, inputType: r.inputType }));
}

export function getVerificationRule(code: string): VerificationRule<unknown> | null {
    return BY_CODE.get(code) ?? null;
}

/**
 * 규칙 디스패치 실행.
 * - 규칙 미설정 → 즉시 ok (검증 생략)
 * - 규칙 정의는 있지만 code 미등록 → 에러
 * - config 파싱 실패 → 에러
 */
export async function runVerification(
    ruleCode: string | null,
    configJson: string | null,
    input: VerifyInput,
    orderData: OrderVerificationData,
): Promise<VerifyResult> {
    if (!ruleCode) return { ok: true };

    const rule = BY_CODE.get(ruleCode);
    if (!rule) return { ok: false, reason: `알 수 없는 검증 규칙: ${ruleCode}` };

    let parsed: unknown;
    try {
        const raw = configJson ? JSON.parse(configJson) : {};
        parsed = rule.configSchema.parse(raw);
    } catch {
        return { ok: false, reason: "검증 설정에 오류가 있습니다" };
    }

    return rule.verify(parsed, input, orderData);
}
