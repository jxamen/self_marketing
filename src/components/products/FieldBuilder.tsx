"use client";

import { useState } from "react";
import { FIELD_TYPES } from "@/lib/db/schema/products";

export type FieldValidation = {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: string;
};

export type FieldItem = {
    fieldKey: string;
    fieldType: string;
    label: string;
    placeholder: string;
    helpText: string;
    isRequired: number;
    defaultValue: string;
    optionsJson: string;
    validationJson: string;
    conditionJson: string;
    groupCode?: string;     // 소속 그룹 code (basic, schedule_quantity, custom_xxx)
    sortOrder: number;
};

export type GroupItem = {
    id?: number;            // server id (없으면 신규)
    code: string;
    name: string;
    isSystem: number;       // 1 = 시스템 그룹 (삭제 불가)
    sortOrder: number;
};

type Props = {
    fields: FieldItem[];
    onChange: React.Dispatch<React.SetStateAction<FieldItem[]>>;
    groups: GroupItem[];
    onGroupsChange: React.Dispatch<React.SetStateAction<GroupItem[]>>;
    onSave?: () => Promise<void>;
    saving?: boolean;
};

const FIELD_TYPE_LABELS: Record<string, string> = {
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

function createEmptyField(sortOrder: number, groupCode: string = "basic"): FieldItem {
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

const SCHEDULE_GROUP_CODE = "schedule_quantity";

/** 조건 파싱 */
type ParsedCondition = { field: string; op: string; value: string };
function parseCond(json: string): ParsedCondition {
    if (!json) return { field: "", op: "eq", value: "" };
    try {
        const c = JSON.parse(json) as { field?: string; op?: string; value?: string | string[] };
        return { field: c.field ?? "", op: c.op ?? "eq", value: Array.isArray(c.value) ? c.value.join(",") : (c.value ?? "") };
    } catch { return { field: "", op: "eq", value: "" }; }
}
function stringifyCond(c: ParsedCondition): string {
    if (!c.field.trim()) return "";
    const v = c.op === "in" || c.op === "nin"
        ? c.value.split(",").map((s) => s.trim()).filter(Boolean)
        : c.value;
    if (c.op === "truthy" || c.op === "falsy") {
        return JSON.stringify({ field: c.field.trim(), op: c.op });
    }
    return JSON.stringify({ field: c.field.trim(), op: c.op, value: v });
}

export function FieldBuilder({ fields, onChange, groups, onGroupsChange, onSave, saving = false }: Props) {
    const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
    // 그룹명 입력 모달 — mode === "create": 새 그룹 추가, "rename": 기존 그룹 이름 변경
    const [groupModal, setGroupModal] = useState<{ mode: "create" | "rename"; targetCode?: string; name: string } | null>(null);

    // 정렬된 그룹
    const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);

    // 그룹별 필드 목록 (그룹 미배정은 basic으로 간주)
    const fieldsByGroup = (groupCode: string) =>
        fields
            .map((f, idx) => ({ f, idx }))
            .filter(({ f }) => (f.groupCode ?? "basic") === groupCode);

    const addFieldInGroup = (groupCode: string) => {
        let nextIdx = -1;
        onChange((prev) => {
            const next = [...prev, createEmptyField(prev.length, groupCode)];
            nextIdx = next.length - 1;
            return next;
        });
        if (nextIdx !== -1) setExpandedIdx(nextIdx);
    };

    // ─── 그룹 조작 ───
    const moveGroup = (groupCode: string, dir: -1 | 1) => {
        onGroupsChange((prev) => {
            const sorted = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
            const idx = sorted.findIndex((g) => g.code === groupCode);
            const t = idx + dir;
            if (idx === -1 || t < 0 || t >= sorted.length) return prev;
            [sorted[idx], sorted[t]] = [sorted[t], sorted[idx]];
            return sorted.map((g, i) => ({ ...g, sortOrder: i }));
        });
    };

    const renameGroup = (groupCode: string, newName: string) => {
        const trimmed = newName.trim();
        if (!trimmed) return;
        onGroupsChange((prev) => prev.map((g) => g.code === groupCode ? { ...g, name: trimmed } : g));
    };

    const openCreateGroupModal = () => setGroupModal({ mode: "create", name: "" });
    const openRenameGroupModal = (g: GroupItem) => setGroupModal({ mode: "rename", targetCode: g.code, name: g.name });
    const submitGroupModal = () => {
        if (!groupModal) return;
        const trimmed = groupModal.name.trim();
        if (!trimmed) return;
        if (groupModal.mode === "create") {
            const code = `custom_${Date.now()}`;
            onGroupsChange((prev) => [...prev, { code, name: trimmed, isSystem: 0, sortOrder: prev.length }]);
        } else if (groupModal.mode === "rename" && groupModal.targetCode) {
            renameGroup(groupModal.targetCode, trimmed);
        }
        setGroupModal(null);
    };

    const removeGroup = (groupCode: string) => {
        const target = groups.find((g) => g.code === groupCode);
        if (!target || target.isSystem === 1) return;
        if (!confirm(`그룹 "${target.name}"을(를) 삭제하시겠습니까? 소속 필드는 "기본 정보"로 이동합니다.`)) return;
        onChange((prev) => prev.map((f) => (f.groupCode === groupCode ? { ...f, groupCode: "basic" } : f)));
        onGroupsChange((prev) => prev.filter((g) => g.code !== groupCode).map((g, i) => ({ ...g, sortOrder: i })));
    };


    const removeField = (idx: number) => {
        onChange((prev) => prev.filter((_, i) => i !== idx).map((f, i) => ({ ...f, sortOrder: i })));
        if (expandedIdx === idx) setExpandedIdx(null);
        else if (expandedIdx !== null && expandedIdx > idx) setExpandedIdx(expandedIdx - 1);
    };

    const updateField = (idx: number, patch: Partial<FieldItem>) => {
        onChange((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
    };

    const moveField = (idx: number, dir: -1 | 1) => {
        let resultTarget = -1;
        onChange((prev) => {
            const myGroup = prev[idx]?.groupCode ?? "basic";
            let targetIdx = idx + dir;
            while (targetIdx >= 0 && targetIdx < prev.length && (prev[targetIdx].groupCode ?? "basic") !== myGroup) {
                targetIdx += dir;
            }
            if (targetIdx < 0 || targetIdx >= prev.length) return prev;
            const updated = [...prev];
            [updated[idx], updated[targetIdx]] = [updated[targetIdx], updated[idx]];
            resultTarget = targetIdx;
            return updated.map((f, i) => ({ ...f, sortOrder: i }));
        });
        if (resultTarget !== -1) setExpandedIdx(resultTarget);
    };

    const parseValidation = (json: string): FieldValidation => {
        if (!json) return {};
        try { return JSON.parse(json) as FieldValidation; } catch { return {}; }
    };

    const setValidation = (idx: number, field: FieldItem, patch: Partial<FieldValidation>) => {
        const current = parseValidation(field.validationJson);
        const merged = { ...current, ...patch };
        // undefined 값 제거
        const clean = Object.fromEntries(
            Object.entries(merged).filter(([, v]) => v !== undefined && v !== ""),
        );
        updateField(idx, { validationJson: Object.keys(clean).length > 0 ? JSON.stringify(clean) : "" });
    };

    const renderValidationRow = (field: FieldItem, idx: number) => {
        const v = parseValidation(field.validationJson);
        const isText = ["TEXT", "TEXTAREA", "URL"].includes(field.fieldType);
        const isNumber = field.fieldType === "NUMBER";

        if (!isText && !isNumber) return null;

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
                            setValidation(idx, field, isNumber ? { min: val } : { minLength: val });
                        }}
                        placeholder={isNumber ? "제한 없음" : "제한 없음"}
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
                            setValidation(idx, field, isNumber ? { max: val } : { maxLength: val });
                        }}
                        placeholder={isNumber ? "제한 없음" : "제한 없음"}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary tabular-nums"
                    />
                </div>
            </div>
        );
    };

    const autoKey = (label: string, idx: number) => {
        // 라벨을 그대로 쓰되 공백만 _ 치환, 비어있으면 field_{idx+1}
        const trimmed = label.trim().replace(/\s+/g, "_");
        return trimmed || `field_${idx + 1}`;
    };

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
                <div>
                    <h2 className="text-[15px] font-semibold text-heading">주문 입력 필드</h2>
                    <p className="mt-0.5 text-[14px] text-muted">
                        클라이언트가 주문 시 입력해야 할 항목을 설정합니다
                    </p>
                </div>
                <span className="text-[14px] text-muted tabular-nums">{fields.length}개 필드</span>
            </div>

            <div className="space-y-3 p-4">
                {sortedGroups.map((group, gIdx) => {
                    const groupFields = fieldsByGroup(group.code);
                    const isSchedule = group.code === SCHEDULE_GROUP_CODE;
                    return (
                        <div key={group.code} className="rounded-lg border border-border bg-background-secondary/30">
                            {/* 그룹 헤더 */}
                            <div className="flex items-center gap-2 border-b border-border-light px-3 py-2">
                                <span className="rounded bg-background-secondary px-2 py-0.5 text-[11px] font-mono text-muted">{group.code}</span>
                                <span className="flex-1 min-w-0 truncate px-2 py-1 text-[14px] font-semibold text-heading">{group.name}</span>
                                <button type="button" onClick={() => openRenameGroupModal(group)}
                                    className="rounded p-1 text-muted hover:bg-background-secondary hover:text-foreground" title="그룹명 변경">
                                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M9.5 2.5L11.5 4.5M2.5 11.5L9.5 4.5L11.5 6.5L4.5 13.5H2.5V11.5Z" /></svg>
                                </button>
                                {group.isSystem === 1 && (
                                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">시스템</span>
                                )}
                                <span className="text-[12px] text-muted tabular-nums">{groupFields.length}개</span>
                                <button type="button" onClick={() => moveGroup(group.code, -1)} disabled={gIdx === 0}
                                    className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 9L7 6L10 9" /></svg>
                                </button>
                                <button type="button" onClick={() => moveGroup(group.code, 1)} disabled={gIdx === sortedGroups.length - 1}
                                    className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 5L7 8L10 5" /></svg>
                                </button>
                                {group.isSystem !== 1 && (
                                    <button type="button" onClick={() => removeGroup(group.code)}
                                        className="rounded p-1 text-muted hover:bg-error/5 hover:text-error" title="그룹 삭제">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                                    </button>
                                )}
                                {onSave && (
                                    <button type="button" onClick={() => onSave()} disabled={saving}
                                        className="ml-1 rounded-md bg-primary px-2.5 py-1 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                        {saving ? "저장 중..." : "저장"}
                                    </button>
                                )}
                            </div>

                            {/* 그룹 안 필드들 */}
                            <div className="space-y-2 p-2">
                                {isSchedule && (
                                    <div className="rounded border border-dashed border-primary/30 bg-primary/5 px-3 py-2 text-[12px] text-primary">
                                        💡 일정·수량 그룹: 시작일/종료일/일수량 또는 모집 인원 입력은 상품 설정에 따라 자동 노출됩니다.
                                    </div>
                                )}
                                {groupFields.length === 0 && !isSchedule && (
                                    <p className="px-3 py-3 text-center text-[12px] text-muted">필드가 없습니다</p>
                                )}
                                {groupFields.map(({ f: field, idx }, gi) => (
                            <div
                                key={idx}
                                className="rounded-lg border border-border bg-background transition-all"
                            >
                                {/* 필드 요약 행 */}
                                <div
                                    className="flex cursor-pointer items-center gap-3 px-4 py-3"
                                    onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                                >
                                    {/* 순서 */}
                                    <span className="flex h-6 w-6 items-center justify-center rounded bg-background-secondary text-[14px] font-semibold text-muted tabular-nums">
                                        {idx + 1}
                                    </span>

                                    {/* 라벨 + 키 */}
                                    <div className="flex-1 min-w-0">
                                        <span className="text-[14px] font-medium text-heading">
                                            {field.label || "(라벨 미입력)"}
                                        </span>
                                        {field.fieldKey && (
                                            <span className="ml-2 text-[14px] text-muted font-mono">
                                                {field.fieldKey}
                                            </span>
                                        )}
                                    </div>

                                    {/* 타입 뱃지 */}
                                    <span className="rounded bg-background-secondary px-2 py-0.5 text-[14px] text-foreground-secondary">
                                        {FIELD_TYPE_LABELS[field.fieldType] || field.fieldType}
                                    </span>

                                    {/* 필수 여부 */}
                                    {field.isRequired === 1 && (
                                        <span className="text-[14px] text-error">필수</span>
                                    )}

                                    {/* 순서 이동 */}
                                    <div className="flex items-center gap-0.5">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); moveField(idx, -1); }}
                                            disabled={gi === 0}
                                            className="rounded p-1 text-muted transition-colors hover:bg-background-secondary disabled:opacity-30"
                                        >
                                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M7 3L7 11M7 3L4 6M7 3L10 6" /></svg>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); moveField(idx, 1); }}
                                            disabled={gi === groupFields.length - 1}
                                            className="rounded p-1 text-muted transition-colors hover:bg-background-secondary disabled:opacity-30"
                                        >
                                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M7 11L7 3M7 11L4 8M7 11L10 8" /></svg>
                                        </button>
                                    </div>

                                    {/* 삭제 */}
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); removeField(idx); }}
                                        className="rounded p-1 text-muted transition-colors hover:bg-error/5 hover:text-error"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                                    </button>

                                    {/* 펼침 화살표 */}
                                    <svg
                                        width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
                                        className={`text-muted transition-transform ${expandedIdx === idx ? "rotate-180" : ""}`}
                                    >
                                        <path d="M4 6L7 9L10 6" />
                                    </svg>
                                </div>

                                {/* 상세 설정 (펼침) */}
                                {expandedIdx === idx && (
                                    <div className="border-t border-border-light px-4 py-4">
                                        <div className="space-y-4">
                                            {/* 0행: 그룹 이동 */}
                                            <div>
                                                <label className="mb-1 block text-[14px] text-foreground-secondary">소속 그룹</label>
                                                <select value={field.groupCode ?? "basic"}
                                                    onChange={(e) => updateField(idx, { groupCode: e.target.value })}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                                    {sortedGroups.map((g) => (
                                                        <option key={g.code} value={g.code}>{g.name}{g.isSystem === 1 ? " (시스템)" : ""}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* 1행: 라벨 + 타입 */}
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-[14px] text-foreground-secondary">라벨 *</label>
                                                    <input
                                                        type="text"
                                                        value={field.label}
                                                        onChange={(e) => {
                                                            const label = e.target.value;
                                                            updateField(idx, {
                                                                label,
                                                                fieldKey: autoKey(label, idx),
                                                            });
                                                        }}
                                                        placeholder="예: 플레이스 URL"
                                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="mb-1 block text-[14px] text-foreground-secondary">필드 유형</label>
                                                    <select
                                                        value={field.fieldType}
                                                        onChange={(e) => {
                                                            const newType = e.target.value;
                                                            // 라벨이 비어있으면 타입에 맞는 기본 라벨 자동 채움
                                                            const patch: Partial<FieldItem> = { fieldType: newType };
                                                            if (!field.label.trim()) {
                                                                const defaultLabel = FIELD_TYPE_LABELS[newType] ?? newType;
                                                                patch.label = defaultLabel;
                                                                patch.fieldKey = autoKey(defaultLabel, idx);
                                                            }
                                                            updateField(idx, patch);
                                                        }}
                                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                                                    >
                                                        {FIELD_TYPES.map((t) => (
                                                            <option key={t} value={t}>
                                                                {FIELD_TYPE_LABELS[t] || t}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            {/* 2행: 플레이스홀더 + 도움말 */}
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-[14px] text-foreground-secondary">플레이스홀더</label>
                                                    <input
                                                        type="text"
                                                        value={field.placeholder}
                                                        onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                                                        placeholder="입력 힌트 텍스트"
                                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="mb-1 block text-[14px] text-foreground-secondary">도움말</label>
                                                    <input
                                                        type="text"
                                                        value={field.helpText}
                                                        onChange={(e) => updateField(idx, { helpText: e.target.value })}
                                                        placeholder="입력 안내 문구"
                                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                                                    />
                                                </div>
                                            </div>

                                            {/* 3행: 기본값(SELECT 아닐 때만) + 필수 여부 */}
                                            {(() => {
                                                const isSelect = field.fieldType === "SELECT" || field.fieldType === "MULTI_SELECT";
                                                return (
                                                    <div className={`grid gap-3 ${isSelect ? "grid-cols-1" : "grid-cols-2"}`}>
                                                        {!isSelect && (
                                                            <div>
                                                                <label className="mb-1 block text-[14px] text-foreground-secondary">기본값</label>
                                                                <input type="text" value={field.defaultValue}
                                                                    onChange={(e) => updateField(idx, { defaultValue: e.target.value })}
                                                                    placeholder="미입력 시 기본값"
                                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <label className="mb-1 block text-[14px] text-foreground-secondary">필수 여부</label>
                                                            <select value={field.isRequired}
                                                                onChange={(e) => updateField(idx, { isRequired: Number(e.target.value) })}
                                                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                                                <option value={1}>필수</option>
                                                                <option value={0}>선택</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                );
                                            })()}

                                            {/* SELECT/MULTI_SELECT 옵션 편집기 — 동적 행 + 기본값 라디오 */}
                                            {(field.fieldType === "SELECT" || field.fieldType === "MULTI_SELECT") && (
                                                <OptionsEditor
                                                    value={field.optionsJson}
                                                    onChange={(v) => updateField(idx, { optionsJson: v })}
                                                    defaultValue={field.defaultValue}
                                                    onDefaultChange={(v) => updateField(idx, { defaultValue: v })}
                                                />
                                            )}

                                            {/* 4행: 검증 규칙 (최소/최대) */}
                                            {renderValidationRow(field, idx)}

                                            {/* 5행: 조건부 노출 */}
                                            {(() => {
                                                const cond = parseCond(field.conditionJson);
                                                const otherFields = fields.filter((_, i) => i !== idx && fields[i].fieldKey);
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
                                                                    onClick={() => updateField(idx, { conditionJson: "" })}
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
                                                                    onChange={(e) => updateField(idx, { conditionJson: stringifyCond({ ...cond, field: e.target.value, value: "" }) })}
                                                                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                                                                    <option value="">(사용 안 함)</option>
                                                                    {otherFields.map((f) => <option key={f.fieldKey} value={f.fieldKey}>{f.label || f.fieldKey}</option>)}
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label className="mb-1 block text-[11px] text-foreground-secondary">연산자</label>
                                                                <select value={cond.op}
                                                                    onChange={(e) => updateField(idx, { conditionJson: stringifyCond({ ...cond, op: e.target.value }) })}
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
                                                                                    updateField(idx, { conditionJson: stringifyCond({ ...cond, value: vals.join(",") }) });
                                                                                }}
                                                                                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                                                                                {refOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                                                            </select>
                                                                        ) : (
                                                                            <select value={cond.value}
                                                                                onChange={(e) => updateField(idx, { conditionJson: stringifyCond({ ...cond, value: e.target.value }) })}
                                                                                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary">
                                                                                <option value="">(선택)</option>
                                                                                {refOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                                                            </select>
                                                                        )
                                                                    ) : (
                                                                        <input type="text" value={cond.value}
                                                                            onChange={(e) => updateField(idx, { conditionJson: stringifyCond({ ...cond, value: e.target.value }) })}
                                                                            disabled={!cond.field}
                                                                            placeholder="예: 방문"
                                                                            className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary disabled:opacity-50" />
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                                {/* 그룹 안에 필드 추가 */}
                                <button type="button" onClick={() => addFieldInGroup(group.code)}
                                    className="w-full rounded-lg border border-dashed border-border py-2 text-[12px] text-muted hover:border-primary hover:text-primary">
                                    + 이 그룹에 필드 추가
                                </button>
                            </div>
                        </div>
                    );
                })}

                {/* 새 그룹 추가 */}
                <button type="button" onClick={openCreateGroupModal}
                    className="w-full rounded-lg border border-dashed border-border py-2.5 text-[13px] text-muted hover:border-primary hover:text-primary">
                    + 새 그룹 추가
                </button>
            </div>

            {/* 그룹명 입력 모달 */}
            {groupModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setGroupModal(null)} />
                    <div className="relative z-10 w-[calc(100%-1rem)] max-w-sm rounded-xl border border-border bg-background shadow-xl">
                        <div className="flex items-center justify-between border-b border-border px-5 py-3">
                            <h3 className="text-[15px] font-semibold text-heading">
                                {groupModal.mode === "create" ? "새 그룹 추가" : "그룹명 변경"}
                            </h3>
                            <button type="button" onClick={() => setGroupModal(null)} className="rounded p-1 text-muted hover:bg-background-secondary">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-5">
                            <label className="mb-1.5 block text-[13px] font-medium text-foreground">그룹명</label>
                            <input
                                type="text"
                                autoFocus
                                value={groupModal.name}
                                onChange={(e) => setGroupModal({ ...groupModal, name: e.target.value })}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") { e.preventDefault(); submitGroupModal(); }
                                    if (e.key === "Escape") setGroupModal(null);
                                }}
                                placeholder="예: 체험 정보"
                                maxLength={100}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                            />
                            <div className="mt-4 flex items-center justify-end gap-2">
                                <button type="button" onClick={() => setGroupModal(null)}
                                    className="rounded-lg border border-border px-3 py-2 text-[13px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                                <button type="button" onClick={submitGroupModal} disabled={!groupModal.name.trim()}
                                    className="rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {groupModal.mode === "create" ? "추가" : "변경"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── 드롭다운 옵션 편집기 ─── */

// 옵션 저장 포맷: 단순 문자열 배열 ["방문", "상품", ...]
// value는 항상 label 과 동일 (자동 생성)
function parseOptionsValue(raw: string): string[] {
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

function stringifyOptions(labels: string[]): string {
    // 편집 중 빈 행도 보존 (UI 라운드트립). 0행일 때만 빈 문자열.
    if (labels.length === 0) return "";
    return JSON.stringify(labels.map((s) => s.trim()));
}

function OptionsEditor({
    value,
    onChange,
    defaultValue,
    onDefaultChange,
}: {
    value: string;
    onChange: (v: string) => void;
    defaultValue: string;
    onDefaultChange: (v: string) => void;
}) {
    const rows = parseOptionsValue(value);

    const save = (next: string[]) => {
        onChange(stringifyOptions(next));
        // 기본값이 제거/변경된 경우 정리
        if (defaultValue && !next.includes(defaultValue)) onDefaultChange("");
    };

    const addRow = () => save([...rows, ""]);
    const removeRow = (idx: number) => save(rows.filter((_, i) => i !== idx));
    const updateRow = (idx: number, label: string) => {
        const prev = rows[idx];
        const next = rows.map((r, i) => (i === idx ? label : r));
        save(next);
        // 기존 label이 기본값이었다면 새 label로 자동 이전
        if (defaultValue === prev) onDefaultChange(label);
    };
    const move = (idx: number, dir: -1 | 1) => {
        const j = idx + dir;
        if (j < 0 || j >= rows.length) return;
        const next = [...rows];
        [next[idx], next[j]] = [next[j], next[idx]];
        save(next);
    };

    return (
        <div className="rounded-lg border border-border-light bg-background-secondary/40 p-3">
            <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-medium text-foreground">선택 옵션</label>
                {defaultValue && (
                    <button type="button" onClick={() => onDefaultChange("")}
                        className="text-[11px] text-foreground-secondary hover:text-error">기본값 해제</button>
                )}
            </div>
            {rows.length === 0 ? (
                <p className="mb-2 text-[12px] text-muted">옵션이 없습니다. 아래 버튼으로 추가하세요.</p>
            ) : (
                <div className="space-y-1.5">
                    {rows.map((label, i) => {
                        const isDefault = !!label && defaultValue === label;
                        return (
                            <div key={i} className="flex items-center gap-2">
                                <label className="flex items-center gap-1.5" title="기본값으로 설정">
                                    <input type="radio" name="opt-default"
                                        checked={isDefault}
                                        disabled={!label.trim()}
                                        onChange={() => onDefaultChange(label)}
                                        className="h-3.5 w-3.5 accent-primary disabled:opacity-40" />
                                </label>
                                <span className="w-5 shrink-0 text-center text-[11px] tabular-nums text-muted">{i + 1}</span>
                                <input type="text" value={label}
                                    onChange={(e) => updateRow(i, e.target.value)}
                                    placeholder="옵션 이름"
                                    className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] outline-none focus:border-primary" />
                                {isDefault && (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">기본값</span>
                                )}
                                <div className="flex items-center">
                                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                                        className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 9L7 6L10 9" /></svg>
                                    </button>
                                    <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1}
                                        className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 5L7 8L10 5" /></svg>
                                    </button>
                                    <button type="button" onClick={() => removeRow(i)}
                                        className="rounded p-1 text-muted hover:bg-error/5 hover:text-error">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            <button type="button" onClick={addRow}
                className="mt-2 w-full rounded-lg border border-dashed border-border py-1.5 text-[12px] text-muted hover:border-primary hover:text-primary">
                + 옵션 추가
            </button>
            <p className="mt-2 text-[11px] text-muted">
                왼쪽 라디오 버튼으로 기본 선택값을 지정할 수 있습니다.
            </p>
        </div>
    );
}

