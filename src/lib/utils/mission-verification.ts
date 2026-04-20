import type { VerificationConfig } from "@/lib/validators/mission-page.validator";

export type VerifyInput = {
    answer?: string;
    // 이미지 업로드는 별도 처리 (image_match 는 수동 검수)
    imageUploaded?: boolean;
};

export type VerifyContext = {
    /** 주문의 order_field_values (fieldKey → fieldValue). exact_text 검증 시 sourceField 로 조회. */
    orderFieldValues: Record<string, string>;
};

export type VerifyResult = {
    ok: boolean;
    /** image_match 는 즉시 자동 검증 불가 → pending 으로 저장해야 함 */
    pending?: boolean;
    reason?: string;
};

/**
 * verification_config 기반 자동 검증.
 * - exact_text: sourceField 로 orderFieldValues 에서 정답을 읽어 answer 와 비교
 * - url_pattern: answer 를 URL 로 보고 regex 매칭
 * - image_match: 파일 업로드 사실 자체만 확인 (실제 유사도 비교는 Phase 3 이미지 서버) → pending
 * - null: 즉시 통과
 */
export function verifySubmission(
    config: VerificationConfig | null | undefined,
    input: VerifyInput,
    ctx: VerifyContext,
): VerifyResult {
    if (!config) return { ok: true };

    if (config.type === "exact_text") {
        const expected = ctx.orderFieldValues[config.sourceField];
        if (expected == null || expected === "") {
            return { ok: false, reason: `주문에 '${config.sourceField}' 값이 없어 정답을 확인할 수 없습니다` };
        }
        const user = input.answer ?? "";
        const match = prepare(user, config.trim, config.caseInsensitive)
            === prepare(expected, config.trim, config.caseInsensitive);
        return match ? { ok: true } : { ok: false, reason: "정답이 일치하지 않습니다" };
    }

    if (config.type === "url_pattern") {
        const ans = input.answer ?? "";
        try {
            const re = new RegExp(config.regex, config.flags ?? undefined);
            return re.test(ans) ? { ok: true } : { ok: false, reason: "URL 패턴이 일치하지 않습니다" };
        } catch {
            return { ok: false, reason: "검증 설정에 오류가 있습니다 (정규식)" };
        }
    }

    if (config.type === "image_match") {
        if (!input.imageUploaded) {
            return { ok: false, reason: "이미지를 업로드하세요" };
        }
        // 자동 유사도 비교는 Phase 3 이미지 서버 연동 후. 지금은 제출 완료만 기록.
        return { ok: true, pending: true };
    }

    return { ok: false, reason: "알 수 없는 검증 타입" };
}

function prepare(s: string, trim: boolean, caseInsensitive: boolean): string {
    let out = s;
    if (trim) out = out.trim();
    if (caseInsensitive) out = out.toLowerCase();
    return out;
}
