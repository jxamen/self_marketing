"use client";

import { useState } from "react";
import { FieldItemEditor } from "./FieldItemEditor";
import { createEmptyField } from "./field-helpers";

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

const SCHEDULE_GROUP_CODE = "schedule_quantity";

type GroupModalState = { mode: "create" | "rename"; targetCode?: string; name: string };

export function FieldBuilder({ fields, onChange, groups, onGroupsChange, onSave, saving = false }: Props) {
    const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
    const [groupModal, setGroupModal] = useState<GroupModalState | null>(null);

    const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);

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
                                <button type="button" onClick={() => setGroupModal({ mode: "rename", targetCode: group.code, name: group.name })}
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
                                    <FieldItemEditor
                                        key={idx}
                                        field={field}
                                        idx={idx}
                                        isFirstInGroup={gi === 0}
                                        isLastInGroup={gi === groupFields.length - 1}
                                        expanded={expandedIdx === idx}
                                        allFields={fields}
                                        sortedGroups={sortedGroups}
                                        onToggleExpand={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                                        onUpdate={(patch) => updateField(idx, patch)}
                                        onRemove={() => removeField(idx)}
                                        onMoveUp={() => moveField(idx, -1)}
                                        onMoveDown={() => moveField(idx, 1)}
                                    />
                                ))}
                                <button type="button" onClick={() => addFieldInGroup(group.code)}
                                    className="w-full rounded-lg border border-dashed border-border py-2 text-[12px] text-muted hover:border-primary hover:text-primary">
                                    + 이 그룹에 필드 추가
                                </button>
                            </div>
                        </div>
                    );
                })}

                <button type="button" onClick={() => setGroupModal({ mode: "create", name: "" })}
                    className="w-full rounded-lg border border-dashed border-border py-2.5 text-[13px] text-muted hover:border-primary hover:text-primary">
                    + 새 그룹 추가
                </button>
            </div>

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
