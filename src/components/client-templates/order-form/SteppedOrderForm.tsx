"use client";

import { useState, useMemo } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import {
    type OrderFormViewProps,
    type OrderFormField,
    buildRenderGroups,
    OrderSummary,
    OrderNoticeCard,
    RenderedGroup,
    type RenderGroup,
} from "./order-form-shared";
import { evaluateCondition } from "@/lib/utils/field-condition";
import { AuthedImage } from "@/components/common/ImageUploadField";
import { formatAddressDisplay } from "@/components/common/AddressSearchInline";
import { parseMissionOptions, getMissionOption } from "@/lib/catalogs/mission-options";
import { parseTags } from "@/components/common/TagsInput";

/**
 * 스텝 위저드 렌더 — 그룹별 1스텝 + 마지막 확인/주문 스텝.
 * fieldRenderMode === 'step' 일 때 variant 대신 사용된다.
 */
export function SteppedOrderForm(p: OrderFormViewProps) {
    const renderGroups = useMemo(() => {
        const all = buildRenderGroups(p.product);
        // 시스템 그룹은 자동 콘텐츠가 있을 수 있어 유지, 일반 그룹은 빈 그룹 제외
        return all.filter((g) => g.isScheduleQuantity || g.fields.length > 0);
    }, [p.product]);

    const totalSteps = renderGroups.length + 1; // +1: 확인 및 주문
    const [step, setStep] = useState(0);
    const isReviewStep = step === renderGroups.length;
    const currentGroup: RenderGroup | undefined = renderGroups[step];

    // 현재 그룹의 필수 필드 미입력 여부 — 다음 버튼 비활성화 판단
    const canAdvance = useMemo(() => {
        if (isReviewStep || !currentGroup) return true;
        const missingRequired = currentGroup.fields.find((f) => {
            if (f.isRequired !== 1) return false;
            // 조건부 노출 false면 검증 스킵
            if (!evaluateCondition(f.conditionJson ?? null, p.fieldValues)) return false;
            const v = (p.fieldValues[f.fieldKey] ?? "").trim();
            return v === "";
        });
        return !missingRequired;
    }, [currentGroup, isReviewStep, p.fieldValues]);

    const goNext = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
    const goPrev = () => setStep((s) => Math.max(s - 1, 0));

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            {/* 좌측 — 스텝 콘텐츠 */}
            <div className="space-y-5 lg:col-span-3">
                {/* 상단 — 상품 설명/안내 (1스텝에만) */}
                {step === 0 && (
                    <>
                        {p.product.description && (
                            <div className="rounded-xl border border-border bg-background p-5">
                                <p className="text-[14px] text-foreground-secondary">{p.product.description}</p>
                            </div>
                        )}
                        <OrderNoticeCard items={p.noticeItems} />
                    </>
                )}

                {/* Stepper Indicator */}
                <Stepper
                    steps={[...renderGroups.map((g) => g.name), "확인 및 주문"]}
                    current={step}
                    onJump={(idx) => { if (idx <= step) setStep(idx); }}
                />

                {/* Step 본문 */}
                <div className="rounded-xl border border-border bg-background p-6">
                    {!isReviewStep && currentGroup && (
                        <RenderedGroup
                            group={currentGroup}
                            product={p.product}
                            renderField={p.renderField}
                            fieldValues={p.fieldValues}
                            setFieldValues={p.setFieldValues}
                            durationDays={p.durationDays}
                            hasAutoQty={p.hasAutoQty}
                            quantity={p.quantity}
                            showHeader={false}
                        />
                    )}

                    {isReviewStep && (
                        <div>
                            <h3 className="mb-4 text-[16px] font-semibold text-heading">주문 확인</h3>
                            <div className="space-y-5">
                                {renderGroups.map((g) => (
                                    <ReviewGroup key={g.code} group={g} fieldValues={p.fieldValues} quantityMode={p.product.quantityMode} quantity={p.quantity} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* 네비게이션 */}
                <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={goPrev} disabled={step === 0}
                        className="rounded-lg border border-border px-5 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary disabled:opacity-40">
                        ← 이전
                    </button>
                    <span className="text-[13px] text-muted tabular-nums">{step + 1} / {totalSteps}</span>
                    {!isReviewStep ? (
                        <button type="button" onClick={goNext} disabled={!canAdvance}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {canAdvance ? "다음 →" : "필수 항목 입력"}
                        </button>
                    ) : (
                        <span className="text-[12px] text-muted">우측 요약에서 주문을 완료하세요</span>
                    )}
                </div>
            </div>

            {/* 우측 — 미리보기 (sticky) */}
            <div className="lg:col-span-2">
                <div className="sticky top-20 rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-4 text-[15px] font-semibold text-heading">주문 요약</h2>
                    <OrderSummary p={p} />
                    {p.remainingBalance < 0 && (
                        <Link href="/wallet" className="mt-2 block text-center text-[13px] text-primary hover:underline">충전하기</Link>
                    )}
                </div>
            </div>
        </div>
    );
}

/** 주문 확인 스텝의 그룹별 입력값 표시 */
function ReviewGroup({ group, fieldValues, quantityMode, quantity }: {
    group: RenderGroup;
    fieldValues: Record<string, string>;
    quantityMode: "daily" | "total";
    quantity: number;
}) {
    const visibleFields = group.fields.filter((f) => evaluateCondition(f.conditionJson ?? null, fieldValues));
    return (
        <div>
            <p className="mb-2 text-[13px] font-semibold text-heading">{group.name}</p>
            <dl className="divide-y divide-border rounded-lg border border-border bg-background-secondary">
                {visibleFields.map((f) => (
                    <ReviewRow key={f.fieldKey} field={f} value={fieldValues[f.fieldKey] ?? ""} />
                ))}
                {group.isScheduleQuantity && (
                    <div className="grid grid-cols-[120px_1fr] items-center gap-3 px-4 py-2.5 text-[14px]">
                        <dt className="text-muted">{quantityMode === "total" ? "모집 인원" : "총수량"}</dt>
                        <dd className="tabular-nums text-foreground">{quantity > 0 ? quantity.toLocaleString() : "-"}</dd>
                    </div>
                )}
                {visibleFields.length === 0 && !group.isScheduleQuantity && (
                    <div className="px-4 py-3 text-[13px] text-muted">입력 항목 없음</div>
                )}
            </dl>
        </div>
    );
}

function ReviewRow({ field, value }: { field: OrderFormField; value: string }) {
    return (
        <div className="grid grid-cols-[120px_1fr] gap-3 px-4 py-2.5 text-[14px]">
            <dt className="text-muted">{field.label}</dt>
            <dd className="min-w-0 text-foreground"><ReviewValue field={field} value={value} /></dd>
        </div>
    );
}

function ReviewValue({ field, value }: { field: OrderFormField; value: string }) {
    const trimmed = (value ?? "").trim();
    if (!trimmed) return <span className="text-muted">-</span>;

    if (field.fieldType === "IMAGE") {
        let keys: string[] = [];
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) keys = parsed.filter((k): k is string => typeof k === "string");
        } catch { keys = [trimmed]; }
        if (keys.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {keys.map((k) => (
                    <div key={k} className="aspect-square overflow-hidden rounded-lg border border-border bg-background-secondary">
                        <AuthedImage src={`/api/v1/client/order-files?key=${encodeURIComponent(k)}`} className="h-full w-full object-cover" />
                    </div>
                ))}
            </div>
        );
    }

    if (field.fieldType === "ADDRESS") {
        return <span className="break-words">{formatAddressDisplay(trimmed) || "-"}</span>;
    }

    if (field.fieldType === "TAGS") {
        const tags = parseTags(trimmed);
        if (tags.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="flex flex-wrap gap-1.5">
                {tags.map((t, i) => (
                    <span key={`${t}-${i}`} className="rounded-full bg-primary/10 px-2 py-0.5 text-[12px] text-primary">{t}</span>
                ))}
            </div>
        );
    }

    if (field.fieldType === "MISSION_OPTIONS") {
        const codes = parseMissionOptions(trimmed);
        if (codes.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="flex flex-wrap gap-1.5">
                {codes.map((c) => {
                    const opt = getMissionOption(c);
                    if (!opt) return null;
                    return (
                        <span key={c} title={opt.desc}
                            className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-[12px] text-primary">
                            <span>{opt.icon}</span><span className="font-medium">{opt.label}</span>
                        </span>
                    );
                })}
            </div>
        );
    }

    if (field.fieldType === "MULTI_SELECT") {
        let labels: string[] = [];
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) labels = parsed.filter((v): v is string => typeof v === "string");
        } catch { labels = trimmed.split(",").map((s) => s.trim()).filter(Boolean); }
        if (labels.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="flex flex-wrap gap-1.5">
                {labels.map((l) => (
                    <span key={l} className="rounded-full bg-primary/10 px-2 py-0.5 text-[12px] text-primary">{l}</span>
                ))}
            </div>
        );
    }

    if (field.fieldType === "TEXTAREA") {
        return <span className="whitespace-pre-wrap break-words">{trimmed}</span>;
    }

    if (field.fieldType === "URL") {
        return <a href={trimmed} target="_blank" rel="noreferrer" className="break-all text-primary hover:underline">{trimmed}</a>;
    }

    return <span className="break-words">{trimmed}</span>;
}

function Stepper({ steps, current, onJump }: {
    steps: string[];
    current: number;
    onJump: (idx: number) => void;
}) {
    return (
        <ol className="flex flex-wrap items-center gap-2">
            {steps.map((label, i) => {
                const active = i === current;
                const done = i < current;
                const clickable = i <= current;
                return (
                    <li key={i} className="flex items-center gap-2">
                        <button type="button" disabled={!clickable} onClick={() => onJump(i)}
                            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                                active ? "bg-primary text-primary-foreground"
                                    : done ? "bg-success/15 text-success hover:bg-success/25"
                                    : "bg-background-secondary text-muted"
                            } ${clickable ? "cursor-pointer" : "cursor-not-allowed"}`}>
                            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                                active ? "bg-white/20"
                                    : done ? "bg-success text-white"
                                    : "bg-border"
                            }`}>{done ? "✓" : i + 1}</span>
                            <span className="font-medium">{label}</span>
                        </button>
                        {i < steps.length - 1 && (
                            <span className="text-muted">›</span>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
