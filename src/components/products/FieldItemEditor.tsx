"use client";

import { useMemo } from "react";
import { FIELD_TYPES } from "@/lib/db/schema/products";
import type { FieldItem, FieldValidation, GroupItem } from "./FieldBuilder";
import { OptionsEditor } from "./OptionsEditor";
import { FIELD_TYPE_LABELS, autoFieldKey, parseCond, parseOptionsValue, stringifyCond, type ConditionOp } from "./field-helpers";

type Props = {
    field: FieldItem;
    idx: number;
    isFirstInGroup: boolean;
    isLastInGroup: boolean;
    expanded: boolean;
    allFields: FieldItem[];
    sortedGroups: GroupItem[];
    onToggleExpand: () => void;
    onUpdate: (patch: Partial<FieldItem>) => void;
    onRemove: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
};

function parseValidation(json: string): FieldValidation {
    if (!json) return {};
    try { return JSON.parse(json) as FieldValidation; } catch { return {}; }
}

function ValidationRow({ field, onUpdate }: { field: FieldItem; onUpdate: (patch: Partial<FieldItem>) => void }) {
    const v = useMemo(() => parseValidation(field.validationJson), [field.validationJson]);
    const isText = ["TEXT", "TEXTAREA", "URL"].includes(field.fieldType);
    const isNumber = field.fieldType === "NUMBER";

    if (!isText && !isNumber) return null;

    const setValidation = (patch: Partial<FieldValidation>) => {
        const merged = { ...v, ...patch };
        const clean = Object.fromEntries(
            Object.entries(merged).filter(([, val]) => val !== undefined && val !== ""),
        );
        onUpdate({ validationJson: Object.keys(clean).length > 0 ? JSON.stringify(clean) : "" });
    };

    return (
        <div className="grid grid-cols-2 gap-3">
            <div>
                <label className="mb-1 block text-[14px] text-foreground-secondary">
                    {isNumber ? "최솟값" : "최소 길이"}
                </label>
                <input
                    type="number"
                    value={isNumber ? (v.min ?? "") : (v.minLength ?? "")}
                    onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined;
                        setValidation(isNumber ? { min: val } : { minLength: val });
                    }}
                    placeholder="제한 없음"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary tabular-nums"
                />
            </div>
            <div>
                <label className="mb-1 block text-[14px] text-foreground-secondary">
                    {isNumber ? "최댓값" : "최대 길이"}
                </label>
                <input
                    type="number"
                    value={isNumber ? (v.max ?? "") : (v.maxLength ?? "")}
                    onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined;
                        setValidation(isNumber ? { max: val } : { maxLength: val });
                    }}
                    placeholder="제한 없음"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary tabular-nums"
                />
            </div>
        </div>
    );
}

function ConditionPanel({ field, idx, allFields, onUpdate }: { field: FieldItem; idx: number; allFields: FieldItem[]; onUpdate: (patch: Partial<FieldItem>) => void }) {
    const cond = useMemo(() => parseCond(field.conditionJson), [field.conditionJson]);
    const otherFields = allFields.filter((_, i) => i !== idx && allFields[i].fieldKey);
    const needsValue = cond.op !== "truthy" && cond.op !== "falsy";
    const refField = cond.field ? otherFields.find((f) => f.fieldKey === cond.field) : undefined;
    const refIsSelect = refField && (refField.fieldType === "SELECT" || refField.fieldType === "MULTI_SELECT");
    const refOptions = refIsSelect ? parseOptionsValue(refField!.optionsJson) : [];
    const isMulti = cond.op === "in" || cond.op === "nin";
    const selected = cond.value.split(",").map((s) => s.trim()).filter(Boolean);

    return (
        <div className="rounded-lg border border-border-light bg-background-secondary/40 p-3">
            <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-medium text-foreground">조건부 노출</label>
                {field.conditionJson && (
                    <button type="button"
                        onClick={() => onUpdate({ conditionJson: "" })}
                        className="text-[12px] text-error hover:underline">조건 제거</button>
                )}
            </div>
            <p className="mb-3 text-[11px] text-muted">
                다른 필드의 값에 따라 이 필드를 표시/숨김 합니다. 예: &quot;타입&quot;이 &quot;방문&quot;일 때만 방문 주소를 받기
            </p>
            <div className={`grid gap-2 ${needsValue ? "grid-cols-3" : "grid-cols-2"}`}>
                <div>
                    <label className="mb-1 block text-[11px] text-foreground-secondary">기준 필드</label>
                    <select value={cond.field}
                        onChange={(e) => onUpdate({ conditionJson: stringifyCond({ ...cond, field: e.target.value, value: "" }) })}
                        className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                        <option value="">(사용 안 함)</option>
                        {otherFields.map((f) => <option key={f.fieldKey} value={f.fieldKey}>{f.label || f.fieldKey}</option>)}
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-[11px] text-foreground-secondary">연산자</label>
                    <select value={cond.op}
                        onChange={(e) => onUpdate({ conditionJson: stringifyCond({ ...cond, op: e.target.value as ConditionOp }) })}
                        disabled={!cond.field}
                        className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary disabled:opacity-50">
                        <option value="eq">같을 때 (=)</option>
                        <option value="ne">다를 때 (≠)</option>
                        <option value="in">포함될 때 (in)</option>
                        <option value="nin">포함되지 않을 때 (not in)</option>
                        <option value="truthy">값이 있을 때</option>
                        <option value="falsy">값이 없을 때</option>
                    </select>
                </div>
                {needsValue && (
                    <div>
                        <label className="mb-1 block text-[11px] text-foreground-secondary">
                            값{isMulti && refIsSelect ? " (여러 개 선택 가능)" : isMulti ? " (콤마 구분)" : ""}
                        </label>
                        {refIsSelect && refOptions.length > 0 ? (
                            isMulti ? (
                                <select multiple value={selected} size={Math.min(Math.max(refOptions.length, 3), 6)}
                                    onChange={(e) => {
                                        const vals = Array.from(e.target.selectedOptions).map((o) => o.value);
                                        onUpdate({ conditionJson: stringifyCond({ ...cond, value: vals.join(",") }) });
                                    }}
                                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                                    {refOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            ) : (
                                <select value={cond.value}
                                    onChange={(e) => onUpdate({ conditionJson: stringifyCond({ ...cond, value: e.target.value }) })}
                                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                                    <option value="">(선택)</option>
                                    {refOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            )
                        ) : (
                            <input type="text" value={cond.value}
                                onChange={(e) => onUpdate({ conditionJson: stringifyCond({ ...cond, value: e.target.value }) })}
                                disabled={!cond.field}
                                placeholder="예: 방문"
                                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary disabled:opacity-50" />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export function FieldItemEditor({
    field,
    idx,
    isFirstInGroup,
    isLastInGroup,
    expanded,
    allFields,
    sortedGroups,
    onToggleExpand,
    onUpdate,
    onRemove,
    onMoveUp,
    onMoveDown,
}: Props) {
    const isSelect = field.fieldType === "SELECT" || field.fieldType === "MULTI_SELECT";

    return (
        <div className="rounded-lg border border-border bg-background transition-all">
            {/* 요약 행 */}
            <div className="flex cursor-pointer items-center gap-3 px-4 py-3" onClick={onToggleExpand}>
                <span className="flex h-6 w-6 items-center justify-center rounded bg-background-secondary text-[14px] font-semibold text-muted tabular-nums">
                    {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                    <span className="text-[14px] font-medium text-heading">
                        {field.label || "(라벨 미입력)"}
                    </span>
                    {field.fieldKey && (
                        <span className="ml-2 text-[14px] text-muted font-mono">{field.fieldKey}</span>
                    )}
                </div>
                <span className="rounded bg-background-secondary px-2 py-0.5 text-[14px] text-foreground-secondary">
                    {FIELD_TYPE_LABELS[field.fieldType] || field.fieldType}
                </span>
                {field.isRequired === 1 && (
                    <span className="text-[14px] text-error">필수</span>
                )}
                <div className="flex items-center gap-0.5">
                    <button type="button" onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={isFirstInGroup}
                        className="rounded p-1 text-muted transition-colors hover:bg-background-secondary disabled:opacity-30">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M7 3L7 11M7 3L4 6M7 3L10 6" /></svg>
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={isLastInGroup}
                        className="rounded p-1 text-muted transition-colors hover:bg-background-secondary disabled:opacity-30">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M7 11L7 3M7 11L4 8M7 11L10 8" /></svg>
                    </button>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }}
                    className="rounded p-1 text-muted transition-colors hover:bg-error/5 hover:text-error">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                </button>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
                    className={`text-muted transition-transform ${expanded ? "rotate-180" : ""}`}>
                    <path d="M4 6L7 9L10 6" />
                </svg>
            </div>

            {/* 상세 설정 */}
            {expanded && (
                <div className="border-t border-border-light px-4 py-4">
                    <div className="space-y-4">
                        {/* 소속 그룹 */}
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">소속 그룹</label>
                            <select value={field.groupCode ?? "basic"}
                                onChange={(e) => onUpdate({ groupCode: e.target.value })}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                {sortedGroups.map((g) => (
                                    <option key={g.code} value={g.code}>{g.name}{g.isSystem === 1 ? " (시스템)" : ""}</option>
                                ))}
                            </select>
                        </div>

                        {/* 라벨 + 타입 */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-[14px] text-foreground-secondary">라벨 *</label>
                                <input type="text" value={field.label}
                                    onChange={(e) => {
                                        const label = e.target.value;
                                        onUpdate({ label, fieldKey: autoFieldKey(label, idx) });
                                    }}
                                    placeholder="예: 플레이스 URL"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                            <div>
                                <label className="mb-1 block text-[14px] text-foreground-secondary">필드 유형</label>
                                <select value={field.fieldType}
                                    onChange={(e) => {
                                        const newType = e.target.value;
                                        const patch: Partial<FieldItem> = { fieldType: newType };
                                        if (!field.label.trim()) {
                                            const defaultLabel = FIELD_TYPE_LABELS[newType] ?? newType;
                                            patch.label = defaultLabel;
                                            patch.fieldKey = autoFieldKey(defaultLabel, idx);
                                        }
                                        onUpdate(patch);
                                    }}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                    {FIELD_TYPES.map((t) => (
                                        <option key={t} value={t}>{FIELD_TYPE_LABELS[t] || t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* 플레이스홀더 + 도움말 */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-[14px] text-foreground-secondary">플레이스홀더</label>
                                <input type="text" value={field.placeholder}
                                    onChange={(e) => onUpdate({ placeholder: e.target.value })}
                                    placeholder="입력 힌트 텍스트"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                            <div>
                                <label className="mb-1 block text-[14px] text-foreground-secondary">도움말</label>
                                <input type="text" value={field.helpText}
                                    onChange={(e) => onUpdate({ helpText: e.target.value })}
                                    placeholder="입력 안내 문구"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                        </div>

                        {/* 기본값 + 필수 여부 (SELECT 계열은 OptionsEditor 에서 기본값 지정) */}
                        <div className={`grid gap-3 ${isSelect ? "grid-cols-1" : "grid-cols-2"}`}>
                            {!isSelect && (
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">기본값</label>
                                    <input type="text" value={field.defaultValue}
                                        onChange={(e) => onUpdate({ defaultValue: e.target.value })}
                                        placeholder="미입력 시 기본값"
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                                </div>
                            )}
                            <div>
                                <label className="mb-1 block text-[14px] text-foreground-secondary">필수 여부</label>
                                <select value={field.isRequired}
                                    onChange={(e) => onUpdate({ isRequired: Number(e.target.value) })}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                    <option value={1}>필수</option>
                                    <option value={0}>선택</option>
                                </select>
                            </div>
                        </div>

                        {isSelect && (
                            <OptionsEditor
                                value={field.optionsJson}
                                onChange={(v) => onUpdate({ optionsJson: v })}
                                defaultValue={field.defaultValue}
                                onDefaultChange={(v) => onUpdate({ defaultValue: v })}
                            />
                        )}

                        <ValidationRow field={field} onUpdate={onUpdate} />

                        <ConditionPanel field={field} idx={idx} allFields={allFields} onUpdate={onUpdate} />
                    </div>
                </div>
            )}
        </div>
    );
}
