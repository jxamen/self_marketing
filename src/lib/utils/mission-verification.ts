import type { VerificationConfig } from "@/lib/validators/mission-page.validator";

export type VerifyInput = {
    answer?: string;
    // 이미지 업로드는 별도 처리 (image_match 는 수동 검수)
    imageUploaded?: boolean;
};

export type VerifyResult = {
    ok: boolean;
    /** image_match 는 즉시 자동 검증 불가 → pending 으로 저장해야 함 */
    pending?: boolean;
    reason?: string;
};

/**
 * verification_config 기반 자동 검증.
 * - exact_text: answer 문자열 비교
 * - url_pattern: answer 를 URL 로 보고 regex 매칭
 * - image_match: 파일 업로드 사실 자체만 확인 (실제 유사도 비교는 Phase 3 이미지 서버) → pending
 * - null: 즉시 통과
 */
export function verifySubmission(config: VerificationConfig | null | undefined, input: VerifyInput): VerifyResult {
    if (!config) return { ok: true };

    if (config.type === "exact_text") {
        const ans = input.answer ?? "";
        const prepared = prepare(ans, config.trim, config.caseInsensitive);
        const match = config.answers.some((a) => prepare(a, config.trim, config.caseInsensitive) === prepared);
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
