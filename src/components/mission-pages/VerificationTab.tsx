"use client";

export type VerificationType = "exact_text" | "image_match" | "url_pattern";

export type VerificationValue =
    | { type: "exact_text"; answers: string[]; caseInsensitive: boolean; trim: boolean }
    | { type: "image_match"; referenceImageUrl: string | null; threshold: number }
    | { type: "url_pattern"; regex: string; flags: string };

export type VerificationState = VerificationValue | null;

type Props = {
    value: VerificationState;
    onChange: (next: VerificationState) => void;
    missionType: "QUIZ" | "CAPTURE_VERIFY";
};

const TYPE_OPTIONS: { code: VerificationType; label: string; description: string }[] = [
    { code: "exact_text", label: "정답 문자열 매칭", description: "참여자가 입력한 텍스트가 미리 지정한 정답과 정확히 일치하는지 검증 (퀴즈)" },
    { code: "image_match", label: "이미지 비교", description: "업로드 이미지를 참조 이미지와 비교 (Phase 3 이미지 서버 연동 전까지는 수동 검수)" },
    { code: "url_pattern", label: "URL 정규식 매칭", description: "참여자가 입력한 URL 이 정규식과 매칭되는지 검증" },
];

function defaultFor(type: VerificationType, missionType: "QUIZ" | "CAPTURE_VERIFY"): VerificationValue {
    if (type === "exact_text") return { type, answers: [""], caseInsensitive: true, trim: true };
    if (type === "image_match") return { type, referenceImageUrl: null, threshold: 0.8 };
    // url_pattern — 기본 플레이스 저장 URL 패턴 예시
    void missionType;
    return { type, regex: "", flags: "i" };
}

export function VerificationTab({ value, onChange, missionType }: Props) {
    const current = value;
    const type = current?.type ?? null;

    const selectType = (t: VerificationType | null) => {
        if (t === null) { onChange(null); return; }
        if (current?.type === t) return;
        onChange(defaultFor(t, missionType));
    };

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <h2 className="mb-3 text-[14px] font-semibold text-heading">검증 타입</h2>
                <p className="mb-4 text-[12px] text-muted">
                    참여자가 제출한 내용을 어떻게 검증할지 선택합니다. 설정 없음이면 참여 기록만 하고 검증은 생략됩니다.
                </p>
                <div className="space-y-2">
                    <label className="flex items-center gap-2">
                        <input type="radio" checked={type === null} onChange={() => selectType(null)} className="accent-primary" />
                        <span className="text-[14px] text-foreground">검증 없음 (제출 즉시 확정)</span>
                    </label>
                    {TYPE_OPTIONS.map((opt) => (
                        <label key={opt.code} className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-3 hover:border-primary/40">
                            <input
                                type="radio"
                                checked={type === opt.code}
                                onChange={() => selectType(opt.code)}
                                className="mt-0.5 accent-primary"
                            />
                            <div className="flex-1">
                                <div className="text-[14px] font-medium text-heading">{opt.label}</div>
                                <div className="text-[12px] text-muted">{opt.description}</div>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {current?.type === "exact_text" && <ExactTextEditor value={current} onChange={onChange} />}
            {current?.type === "image_match" && <ImageMatchEditor value={current} onChange={onChange} />}
            {current?.type === "url_pattern" && <UrlPatternEditor value={current} onChange={onChange} />}
        </div>
    );
}

function ExactTextEditor({ value, onChange }: {
    value: Extract<VerificationValue, { type: "exact_text" }>;
    onChange: (v: VerificationValue) => void;
}) {
    const setAnswer = (idx: number, text: string) => {
        const next = [...value.answers];
        next[idx] = text;
        onChange({ ...value, answers: next });
    };
    const addAnswer = () => onChange({ ...value, answers: [...value.answers, ""] });
    const removeAnswer = (idx: number) => {
        if (value.answers.length <= 1) return;
        onChange({ ...value, answers: value.answers.filter((_, i) => i !== idx) });
    };

    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">정답 목록</h3>
            <p className="mb-3 text-[12px] text-muted">여러 정답 중 하나와 일치하면 통과.</p>
            <div className="space-y-2">
                {value.answers.map((ans, i) => (
                    <div key={i} className="flex gap-2">
                        <input
                            type="text"
                            value={ans}
                            onChange={(e) => setAnswer(i, e.target.value)}
                            placeholder={`정답 ${i + 1}`}
                            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary"
                        />
                        <button
                            type="button"
                            onClick={() => removeAnswer(i)}
                            disabled={value.answers.length <= 1}
                            className="rounded-md border border-border px-2 text-[12px] text-error hover:bg-error/10 disabled:opacity-40"
                        >
                            ✕
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={addAnswer}
                    className="rounded-md border border-dashed border-border px-3 py-2 text-[12px] text-muted hover:border-primary hover:text-primary"
                >
                    + 정답 추가
                </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-[13px] text-foreground">
                    <input
                        type="checkbox"
                        checked={value.caseInsensitive}
                        onChange={(e) => onChange({ ...value, caseInsensitive: e.target.checked })}
                        className="accent-primary"
                    />
                    대소문자 무시
                </label>
                <label className="flex items-center gap-2 text-[13px] text-foreground">
                    <input
                        type="checkbox"
                        checked={value.trim}
                        onChange={(e) => onChange({ ...value, trim: e.target.checked })}
                        className="accent-primary"
                    />
                    앞뒤 공백 제거
                </label>
            </div>
        </div>
    );
}

function ImageMatchEditor({ value, onChange }: {
    value: Extract<VerificationValue, { type: "image_match" }>;
    onChange: (v: VerificationValue) => void;
}) {
    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">이미지 비교 설정</h3>
            <p className="mb-3 text-[12px] text-muted">
                참조 이미지가 있으면 업로드 이미지와 유사도를 비교합니다. Phase 3 이미지 서버 연동 전까지는 <span className="text-error">수동 검수</span> 대기 상태로 기록됩니다.
            </p>
            <div className="space-y-3">
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">참조 이미지 URL</label>
                    <input
                        type="url"
                        value={value.referenceImageUrl ?? ""}
                        onChange={(e) => onChange({ ...value, referenceImageUrl: e.target.value || null })}
                        placeholder="https://example.com/reference.png"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">
                        통과 임계값: <span className="tabular-nums">{value.threshold.toFixed(2)}</span>
                    </label>
                    <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={value.threshold}
                        onChange={(e) => onChange({ ...value, threshold: Number(e.target.value) })}
                        className="w-full accent-primary"
                    />
                    <p className="mt-1 text-[11px] text-muted">0 = 모든 이미지 통과, 1 = 완전 일치만 통과</p>
                </div>
            </div>
        </div>
    );
}

function UrlPatternEditor({ value, onChange }: {
    value: Extract<VerificationValue, { type: "url_pattern" }>;
    onChange: (v: VerificationValue) => void;
}) {
    let regexValid = true;
    let regexError = "";
    try {
        if (value.regex) new RegExp(value.regex, value.flags || undefined);
    } catch (e) {
        regexValid = false;
        regexError = e instanceof Error ? e.message : "잘못된 정규식";
    }

    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">URL 정규식 설정</h3>
            <p className="mb-3 text-[12px] text-muted">
                참여자가 입력한 URL 이 정규식과 매칭되면 통과. 예: <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">^https?://m\.search\.naver\.com/.+</code>
            </p>
            <div className="space-y-3">
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">정규식 패턴</label>
                    <input
                        type="text"
                        value={value.regex}
                        onChange={(e) => onChange({ ...value, regex: e.target.value })}
                        placeholder="^https?://naver\.com/.+"
                        className={`w-full rounded-lg border bg-background px-3 py-2 text-[14px] font-mono outline-none focus:border-primary ${regexValid ? "border-border" : "border-error"}`}
                    />
                    {!regexValid && <p className="mt-1 text-[12px] text-error">{regexError}</p>}
                </div>
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">Flags</label>
                    <input
                        type="text"
                        value={value.flags}
                        onChange={(e) => onChange({ ...value, flags: e.target.value })}
                        placeholder="i (대소문자 무시), g, m, s ..."
                        maxLength={10}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono outline-none focus:border-primary"
                    />
                </div>
            </div>
        </div>
    );
}
