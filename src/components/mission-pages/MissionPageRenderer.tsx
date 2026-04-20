"use client";

/**
 * 미션 페이지 렌더러 — 테마 분리의 핵심.
 *
 * v2 스킨 구조: 2단 안내(instructionsPart1 + copy button + instructionsPart2)
 * + 단계별 상세 이미지(stepImages) + 하단 시작/정답 버튼.
 * themeConfig 에 따라 spacing/radius/primary 만 바꿔서 다른 디자인 variant 구현.
 */

import { useState } from "react";
import { type EntryMethod, type StartMethodRatio, pickEntryMethod, buildStartUrls, openStartUrl } from "@/lib/utils/mission-start-url";

type Slots = Record<string, unknown>;

type ThemeConfig = {
    primary?: string;
    radius?: string;
    background?: string;
    surface?: string;
    spacing?: "tight" | "comfortable";
    layoutVariant?: "stacked" | "card-stack";
    imageFit?: "cover" | "contain";
};

export type SubmitResult = { ok: boolean; message?: string };
export type SubmitInput = { answer?: string; file?: File };

type Props = {
    missionType: "QUIZ" | "CAPTURE_VERIFY";
    themeCode: string;
    themeConfig?: ThemeConfig | null;
    slots: Slots;
    preview?: boolean;
    // 미션 시작 방식
    entryMethods?: EntryMethod[];
    startRatios?: StartMethodRatio[];
    sampleKeyword?: string;
    productName?: string;
    // 참여자 제출 (preview=false 인 랜딩 페이지에서 전달)
    onSubmit?: (input: SubmitInput) => Promise<SubmitResult>;
    // 하단 버튼 뷰포트 고정. 미지정 시 랜딩(!preview) 에서만 자동 적용.
    fixedBottom?: boolean;
    // 검증 타입 (제출 UI 결정용). image_match → 파일 업로드, 그 외 → 텍스트 입력.
    verificationType?: "exact_text" | "image_match" | "url_pattern" | null;
};

export function MissionPageRenderer({ missionType, themeCode, themeConfig, slots, preview, entryMethods, startRatios, sampleKeyword, productName, onSubmit, fixedBottom, verificationType }: Props) {
    const cfg: ThemeConfig = themeConfig ?? {};
    const tight = cfg.spacing === "tight";
    const isCardStack = cfg.layoutVariant === "card-stack";
    const imgClass = cfg.imageFit === "contain" ? "object-contain" : "object-cover";

    const style = {
        ["--mp-primary" as string]: cfg.primary ?? "#533afd",
        ["--mp-radius" as string]: cfg.radius ?? "12px",
        ["--mp-bg" as string]: cfg.background ?? "#ffffff",
        ["--mp-surface" as string]: cfg.surface ?? "#f6f8fa",
    } as React.CSSProperties;

    const s = slots as Record<string, string | string[] | number | undefined>;

    const part1 = typeof s.instructionsPart1 === "string" ? s.instructionsPart1 : (typeof s.instructionText === "string" ? s.instructionText : "");
    const part2 = typeof s.instructionsPart2 === "string" ? s.instructionsPart2 : "";
    const copyLabel = typeof s.copyButtonLabel === "string" && s.copyButtonLabel ? s.copyButtonLabel : "키워드 복사하기";
    const copyText = typeof s.searchKeyword === "string" && s.searchKeyword ? s.searchKeyword : (typeof s.copyKeyword === "string" ? s.copyKeyword : "");
    const detailTitle = typeof s.detailTitle === "string" && s.detailTitle ? s.detailTitle : "자세한 참여 방법";
    const startLabel = typeof s.startButtonLabel === "string" && s.startButtonLabel ? s.startButtonLabel : "미션 시작하기";
    const submitLabel = typeof s.submitButtonLabel === "string" && s.submitButtonLabel
        ? s.submitButtonLabel
        : (typeof s.submitLabel === "string" && s.submitLabel ? s.submitLabel : (missionType === "QUIZ" ? "정답 입력하기" : "캡쳐 업로드"));

    const startButtonColor = typeof s.startButtonColor === "string" && s.startButtonColor ? s.startButtonColor : "";
    const startButtonStyle = typeof s.startButtonStyle === "string" && s.startButtonStyle === "solid" ? "solid" : "outline";
    const submitButtonColor = typeof s.submitButtonColor === "string" && s.submitButtonColor ? s.submitButtonColor : "";
    const submitButtonStyle = typeof s.submitButtonStyle === "string" && s.submitButtonStyle === "outline" ? "outline" : "solid";

    // 하단 버튼 고정 여부 — 명시된 값 우선, 없으면 랜딩(preview=false) 에서만 true.
    const useFixedBottom = fixedBottom ?? !preview;

    return (
        <div style={style} className="mx-auto max-w-md" data-theme={themeCode}>
            <div className={`flex flex-col ${tight ? "gap-2" : "gap-3"} ${useFixedBottom ? "pb-[96px]" : ""}`}
                style={{ background: "var(--mp-bg)" }}>

                {/* ─ 브랜드 + 헤드라인 ─ */}
                {(s.brandName || s.headline) && (
                    <div className="px-4 pt-5 text-center">
                        {s.brandName && (
                            <span className="inline-block rounded-full px-3 py-1 text-[12px] font-semibold text-white"
                                style={{ background: "var(--mp-primary)" }}>
                                {String(s.brandName)}
                            </span>
                        )}
                        {s.headline && (
                            <h2 className="mt-2 text-[17px] font-bold leading-snug text-[#061b31]">
                                {String(s.headline)}
                            </h2>
                        )}
                    </div>
                )}

                {/* ─ 1단계 카드 ─ */}
                {part1 && (
                    <InstructionCard tight={tight} cardStack={isCardStack}>
                        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#1f2937]">{part1}</p>
                        {copyText && (
                            <CopyButton label={copyLabel} text={copyText} disabled={preview} />
                        )}
                    </InstructionCard>
                )}

                {/* ─ 2단계 카드 ─ */}
                {part2 && (
                    <InstructionCard tight={tight} cardStack={isCardStack}>
                        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#1f2937]">{part2}</p>
                    </InstructionCard>
                )}

                {/* ─ 외부 링크 (옵션) ─ */}
                {s.externalUrl && (
                    <div className="px-4">
                        <a href={preview ? undefined : String(s.externalUrl)} target="_blank" rel="noreferrer"
                            className="block rounded-lg border py-3 text-center text-[14px] font-medium"
                            style={{ borderColor: "var(--mp-primary)", color: "var(--mp-primary)", borderRadius: "var(--mp-radius)" }}>
                            {String(s.externalButtonLabel ?? "외부 페이지 열기")}
                        </a>
                    </div>
                )}

                {/* ─ 단계별 상세 이미지 ─ */}
                {Array.isArray(s.stepImages) && s.stepImages.length > 0 && (
                    <div className="px-4 pb-2 pt-3">
                        <h3 className="mb-3 text-center text-[15px] font-bold text-[#061b31]">{detailTitle}</h3>
                        <div className={isCardStack ? "space-y-3" : "space-y-2"}>
                            {s.stepImages.map((src, i) => (
                                <div key={i} className="overflow-hidden border"
                                    style={{ borderColor: "rgba(0,0,0,0.06)", borderRadius: "var(--mp-radius)" }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={String(src)} alt={`step-${i + 1}`}
                                        className={`w-full ${imgClass}`} />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ─ 주의사항 ─ */}
                {s.warningText && (
                    <div className="px-4">
                        <p className="whitespace-pre-wrap rounded-md border border-red-200 bg-red-50 p-3 text-[12.5px] leading-relaxed text-red-700">
                            {String(s.warningText)}
                        </p>
                    </div>
                )}

                {/* ─ 딥링크 (옵션) ─ */}
                {s.deepLinkUrl && (
                    <div className="px-4">
                        <a href={preview ? undefined : String(s.deepLinkUrl)}
                            className="block rounded-lg py-3 text-center text-[15px] font-semibold text-white"
                            style={{ background: "var(--mp-primary)", borderRadius: "var(--mp-radius)" }}>
                            {String(s.deepLinkLabel ?? "외부로 이동")}
                        </a>
                    </div>
                )}

                {/* ─ 하단 고정 버튼 영역 ─ */}
                <div
                    className={`flex gap-2 border-t p-4 ${useFixedBottom ? "fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md" : "mt-2"}`}
                    style={{ borderColor: "rgba(0,0,0,0.06)", background: "var(--mp-bg)" }}
                >
                    <StartMissionButton
                        label={startLabel}
                        entryMethods={entryMethods}
                        startRatios={startRatios}
                        sampleKeyword={sampleKeyword}
                        productName={productName ?? (typeof s.brandName === "string" ? s.brandName : undefined)}
                        preview={preview}
                        color={startButtonColor}
                        variant={startButtonStyle}
                    />
                    {(() => {
                        // 검증 타입 명시: image_match → 파일 업로드, exact_text/url_pattern → 텍스트 입력
                        // 미지정(null): missionType 기반 기본 (QUIZ=텍스트, CAPTURE_VERIFY=파일)
                        const useCapture = verificationType === "image_match"
                            || (verificationType == null && missionType === "CAPTURE_VERIFY");
                        return useCapture
                            ? <CaptureSubmitButton label={submitLabel} preview={preview} color={submitButtonColor} variant={submitButtonStyle} onSubmit={onSubmit} />
                            : <QuizSubmitButton label={submitLabel} preview={preview} color={submitButtonColor} variant={submitButtonStyle} onSubmit={onSubmit} />;
                    })()}
                </div>
            </div>
        </div>
    );
}

function InstructionCard({ tight, cardStack, children }: { tight: boolean; cardStack: boolean; children: React.ReactNode }) {
    return (
        <div className={`mx-4 space-y-3 border ${tight ? "p-3" : "p-4"}`}
            style={{
                background: "var(--mp-surface)",
                borderColor: cardStack ? "transparent" : "rgba(0,0,0,0.06)",
                borderRadius: "var(--mp-radius)",
            }}>
            {children}
        </div>
    );
}

function CopyButton({ label, text, disabled }: { label: string; text: string; disabled?: boolean }) {
    const [copied, setCopied] = useState(false);
    return (
        <button type="button" disabled={disabled}
            onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="w-full rounded-lg border-2 border-dashed py-2.5 text-[13.5px] font-semibold"
            style={{ borderColor: "var(--mp-primary)", color: "var(--mp-primary)", borderRadius: "var(--mp-radius)" }}>
            {copied ? "복사됨!" : `${label}${text ? ` (${text})` : ""}`}
        </button>
    );
}

function StartMissionButton({ label, entryMethods, startRatios, sampleKeyword, productName, preview, color, variant }: {
    label: string;
    entryMethods?: EntryMethod[];
    startRatios?: StartMethodRatio[];
    sampleKeyword?: string;
    productName?: string;
    preview?: boolean;
    color?: string;
    variant?: "outline" | "solid";
}) {
    const [toast, setToast] = useState<string>("");

    const handleClick = () => {
        const methods = entryMethods ?? [];
        if (methods.length === 0) {
            if (preview) {
                setToast("활성화된 엔트리 방식이 없습니다");
                setTimeout(() => setToast(""), 2500);
            }
            return;
        }
        const picked = pickEntryMethod(startRatios ?? [], methods);
        if (!picked) return;
        const urls = buildStartUrls(picked.method, {
            keyword: sampleKeyword || "맛집",
            productName: productName || "샘플 플레이스",
        }, picked.fallbackOverride);
        if (preview) {
            setToast(`열림: ${picked.method.label}${picked.fallbackOverride ? " (fallback 오버라이드)" : ""}`);
            setTimeout(() => setToast(""), 2500);
        }
        // 앱 스킴 → 1.5초 내 앱 전환 없으면 웹 URL 자동 fallback.
        // preview 모드에서는 새 탭으로 열어 preview 페이지 유지.
        openStartUrl(urls, { newTab: preview });
    };

    const effectiveColor = color || "var(--mp-primary)";
    const isOutline = variant !== "solid";
    const buttonStyle: React.CSSProperties = isOutline
        ? { borderColor: effectiveColor, color: effectiveColor, borderRadius: "var(--mp-radius)" }
        : { background: effectiveColor, color: "#fff", borderColor: "transparent", borderRadius: "var(--mp-radius)" };

    return (
        <>
            <button type="button" onClick={handleClick}
                className={`flex-1 rounded-lg border py-3 text-[14px] font-medium ${isOutline ? "hover:bg-black/5" : "hover:brightness-95"}`}
                style={buttonStyle}>
                {label}
            </button>
            {toast && (
                <div className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-black/80 px-4 py-2 text-[13px] text-white shadow-lg">
                    {toast}
                </div>
            )}
        </>
    );
}

function QuizSubmitButton({ label, preview, color, variant, onSubmit }: {
    label: string; preview?: boolean; color?: string; variant?: "outline" | "solid";
    onSubmit?: (input: SubmitInput) => Promise<SubmitResult>;
}) {
    const [open, setOpen] = useState(false);
    const [answer, setAnswer] = useState("");
    const effectiveColor = color || "var(--mp-primary)";
    const isOutline = variant === "outline";
    const buttonStyle: React.CSSProperties = isOutline
        ? { border: `1px solid ${effectiveColor}`, color: effectiveColor, borderRadius: "var(--mp-radius)", background: "transparent" }
        : { background: effectiveColor, color: "#fff", borderRadius: "var(--mp-radius)" };
    return (
        <>
            <button type="button" onClick={() => setOpen(true)}
                className={`flex-1 rounded-lg py-3 text-[14px] font-semibold ${isOutline ? "hover:bg-black/5" : "hover:brightness-95"}`}
                style={buttonStyle}>
                {label}
            </button>
            {open && (
                <AnswerBottomSheet answer={answer} setAnswer={setAnswer} onClose={() => setOpen(false)} preview={preview} submitColor={effectiveColor} onSubmit={onSubmit} />
            )}
        </>
    );
}

function AnswerBottomSheet({ answer, setAnswer, onClose, preview, submitColor, onSubmit }: {
    answer: string; setAnswer: (v: string) => void; onClose: () => void; preview?: boolean; submitColor?: string;
    onSubmit?: (input: SubmitInput) => Promise<SubmitResult>;
}) {
    const sheetSubmitColor = submitColor || "var(--mp-primary)";
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<SubmitResult | null>(null);

    const handleSubmit = async () => {
        if (!answer || preview || !onSubmit) return;
        setSubmitting(true);
        setResult(null);
        try {
            const r = await onSubmit({ answer });
            setResult(r);
        } catch (e) {
            setResult({ ok: false, message: e instanceof Error ? e.message : "제출 실패" });
        } finally { setSubmitting(false); }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end" style={{ animation: "mp-fade-in 0.18s ease" }}>
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            <div className="relative z-10 w-full rounded-t-[20px] bg-white shadow-2xl"
                style={{ animation: "mp-slide-up 0.22s cubic-bezier(0.32,0.72,0,1)" }}>
                <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
                    <h1 className="text-[17px] font-bold text-[#222]">정답 입력</h1>
                    <button type="button" onClick={onClose} aria-label="닫기"
                        className="-mr-1 rounded-full p-1 text-neutral-500 hover:bg-neutral-100">
                        <svg width="24" height="24" viewBox="0 0 36 36" fill="none">
                            <path d="M11 11L25 25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            <path d="M25 11L11 25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
                <div className="px-5 py-5">
                    <div className="relative">
                        <input type="text" value={answer} onChange={(e) => setAnswer(e.target.value)}
                            placeholder="정답을 입력해 주세요" autoComplete="off" autoFocus
                            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 pr-9 text-[15px] outline-none focus:border-[var(--mp-primary)]" />
                        {answer && (
                            <button type="button" onClick={() => setAnswer("")} aria-label="입력 지우기"
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:bg-neutral-100">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                    <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.3" />
                                    <path d="M9 9l6 6M15 9l-6 6" stroke="white" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
                {result && (
                    <div className={`mx-5 mb-3 rounded-lg px-4 py-2.5 text-[13px] ${result.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                        {result.message ?? (result.ok ? "참여가 확정되었습니다" : "검증에 실패했습니다")}
                    </div>
                )}
                <button type="button" disabled={!answer || preview || submitting || result?.ok}
                    onClick={handleSubmit}
                    className="w-full py-4 text-[15px] font-semibold text-white disabled:opacity-60"
                    style={{ background: sheetSubmitColor }}>
                    {submitting ? "확인 중..." : result?.ok ? "완료" : "정답 확인"}
                </button>
            </div>
            <style>{`
                @keyframes mp-fade-in { from { opacity: 0 } to { opacity: 1 } }
                @keyframes mp-slide-up { from { transform: translateY(100%) } to { transform: translateY(0) } }
            `}</style>
        </div>
    );
}

function CaptureSubmitButton({ label, preview, color, variant, onSubmit }: {
    label: string; preview?: boolean; color?: string; variant?: "outline" | "solid";
    onSubmit?: (input: SubmitInput) => Promise<SubmitResult>;
}) {
    const [fileName, setFileName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<SubmitResult | null>(null);
    const effectiveColor = color || "var(--mp-primary)";
    const isOutline = variant === "outline";
    const style: React.CSSProperties = isOutline
        ? { border: `1px solid ${effectiveColor}`, color: effectiveColor, borderRadius: "var(--mp-radius)", background: "transparent" }
        : { background: effectiveColor, color: "#fff", borderRadius: "var(--mp-radius)" };

    const handleFile = async (f: File) => {
        setFileName(f.name);
        if (preview || !onSubmit) return;
        setSubmitting(true);
        setResult(null);
        try {
            const r = await onSubmit({ file: f });
            setResult(r);
        } catch (e) {
            setResult({ ok: false, message: e instanceof Error ? e.message : "제출 실패" });
        } finally { setSubmitting(false); }
    };

    return (
        <div className="flex-1">
            <label className="flex cursor-pointer justify-center rounded-lg py-3 text-center text-[14px] font-semibold"
                style={style}>
                {submitting ? "업로드 중..." : result?.ok ? "완료" : fileName ? `${fileName.slice(0, 14)}...` : label}
                <input type="file" accept="image/*" className="hidden" disabled={submitting || result?.ok}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            </label>
            {result && (
                <div className={`mt-2 rounded-lg px-3 py-2 text-[12px] ${result.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                    {result.message ?? (result.ok ? "참여가 확정되었습니다" : "검증에 실패했습니다")}
                </div>
            )}
        </div>
    );
}
