"use client";

import { useState, useRef, type ReactNode } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import {
    DEFAULT_DASHBOARD_BLOCKS, COLORABLE_BLOCKS,
    type DashboardBlock, type DashboardBlockId,
} from "@/lib/templates/dashboard-blocks";

/**
 * 총판 관리자용 대시보드 인라인 편집 래퍼
 * - 편집 모드 토글
 * - 드래그 앤 드롭 순서 변경
 * - 블록별 너비 토글/숨김 인라인 조작
 * - 저장 시 /api/v1/distributor/profile 의 themeJson.dashboardBlocks 업데이트
 */
export function DashboardEditor({
    canEdit,
    initialBlocks,
    renderBlock,
}: {
    canEdit: boolean;
    initialBlocks: DashboardBlock[];
    renderBlock: (block: DashboardBlock) => ReactNode;
}) {
    const [editing, setEditing] = useState(false);
    const [blocks, setBlocks] = useState<DashboardBlock[]>(initialBlocks);
    const [savedSnapshot, setSavedSnapshot] = useState<DashboardBlock[]>(initialBlocks);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState("");
    const dragIndex = useRef<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

    const sorted = [...blocks].sort((a, b) => a.order - b.order);
    const visible = editing ? sorted : sorted.filter((b) => b.enabled);

    const update = (id: DashboardBlockId, patch: Partial<DashboardBlock>) => {
        setBlocks((prev) => prev.map((b) => b.id === id ? { ...b, ...patch } : b));
    };

    const handleDragStart = (e: React.DragEvent, index: number) => {
        dragIndex.current = index;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
    };
    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDragOverIndex(index);
    };
    const handleDragEnd = () => {
        dragIndex.current = null;
        setDragOverIndex(null);
    };
    const handleDrop = (e: React.DragEvent, targetIndex: number) => {
        e.preventDefault();
        const from = dragIndex.current;
        dragIndex.current = null;
        setDragOverIndex(null);
        if (from === null || from === targetIndex) return;

        const next = [...sorted];
        const [moved] = next.splice(from, 1);
        next.splice(targetIndex, 0, moved);
        // order 재계산
        setBlocks(next.map((b, i) => ({ ...b, order: (i + 1) * 10 })));
    };

    const cancel = () => {
        setBlocks(savedSnapshot);
        setEditing(false);
        setMsg("");
    };

    const resetToDefault = () => {
        if (!confirm("기본값으로 초기화하시겠습니까? 저장 전에는 되돌릴 수 있습니다.")) return;
        setBlocks([...DEFAULT_DASHBOARD_BLOCKS]);
    };

    const save = async () => {
        setSaving(true);
        setMsg("");
        try {
            // 기존 themeJson 유지 + dashboardBlocks 만 교체
            const profileRes = await apiFetch("/api/v1/distributor/profile");
            const profileJson = await profileRes.json() as { data?: { themeJson: string | null } };
            let existing: Record<string, unknown> = {};
            if (profileJson.data?.themeJson) {
                try { existing = JSON.parse(profileJson.data.themeJson); } catch { /* skip */ }
            }
            const themeJson = JSON.stringify({ ...existing, dashboardBlocks: blocks });

            const res = await apiFetch("/api/v1/distributor/profile", {
                method: "PATCH",
                body: JSON.stringify({ themeJson }),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                setMsg(json.error?.message ?? "저장 실패");
                return;
            }
            setSavedSnapshot(blocks);
            setMsg("저장되었습니다");
            setTimeout(() => setMsg(""), 2000);
            setEditing(false);
        } catch {
            setMsg("네트워크 오류");
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {/* 편집 모드 토글 버튼 — canEdit 일 때만 */}
            {canEdit && !editing && (
                <div className="mb-4 flex justify-end">
                    <button onClick={() => setEditing(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-[13px] font-medium text-primary hover:bg-primary/10">
                        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M14 2L18 6L6 18H2V14L14 2Z" />
                        </svg>
                        대시보드 편집
                    </button>
                </div>
            )}

            {editing && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
                    <span className="text-[13px] font-medium text-primary">편집 모드</span>
                    <span className="text-[12px] text-foreground-secondary">블록을 드래그해 순서를 변경하세요</span>
                    <div className="ml-auto flex items-center gap-2">
                        {msg && <span className="text-[13px] text-primary">{msg}</span>}
                        <button onClick={resetToDefault}
                            className="rounded-md border border-border bg-background px-3 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary">
                            기본값
                        </button>
                        <button onClick={cancel}
                            className="rounded-md border border-border bg-background px-3 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary">
                            취소
                        </button>
                        <button onClick={save} disabled={saving}
                            className="rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {saving ? "저장 중..." : "저장"}
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {visible.map((b) => (
                    <div
                        key={b.id}
                        draggable={editing}
                        onDragStart={(e) => handleDragStart(e, sorted.findIndex((x) => x.id === b.id))}
                        onDragOver={(e) => handleDragOver(e, sorted.findIndex((x) => x.id === b.id))}
                        onDragEnd={handleDragEnd}
                        onDrop={(e) => handleDrop(e, sorted.findIndex((x) => x.id === b.id))}
                        className={`relative transition-all ${
                            b.colSpan === 2 ? "lg:col-span-2" : "lg:col-span-1"
                        } ${editing ? "cursor-move" : ""} ${
                            dragOverIndex === sorted.findIndex((x) => x.id === b.id) && editing
                                ? "ring-2 ring-primary ring-offset-2"
                                : ""
                        } ${editing && !b.enabled ? "opacity-50" : ""}`}
                    >
                        {editing && (
                            <div className="absolute -top-3 left-2 z-10 flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-1 shadow-sm">
                                <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted">
                                    <circle cx="6" cy="5" r="1" fill="currentColor" /><circle cx="10" cy="5" r="1" fill="currentColor" /><circle cx="14" cy="5" r="1" fill="currentColor" />
                                    <circle cx="6" cy="10" r="1" fill="currentColor" /><circle cx="10" cy="10" r="1" fill="currentColor" /><circle cx="14" cy="10" r="1" fill="currentColor" />
                                    <circle cx="6" cy="15" r="1" fill="currentColor" /><circle cx="10" cy="15" r="1" fill="currentColor" /><circle cx="14" cy="15" r="1" fill="currentColor" />
                                </svg>
                                <div className="flex items-center gap-0.5 border-l border-border pl-1">
                                    <button onClick={() => update(b.id, { colSpan: b.colSpan === 2 ? 1 : 2 })}
                                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-foreground-secondary hover:bg-background-secondary"
                                        title={b.colSpan === 2 ? "반 너비로" : "전체 너비로"}>
                                        {b.colSpan === 2 ? "반" : "전체"}
                                    </button>
                                    <button onClick={() => update(b.id, { enabled: !b.enabled })}
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${b.enabled ? "text-primary" : "text-muted"} hover:bg-background-secondary`}
                                        title={b.enabled ? "숨기기" : "노출하기"}>
                                        {b.enabled ? "노출" : "숨김"}
                                    </button>
                                    {COLORABLE_BLOCKS.includes(b.id) && (
                                        <div className="flex items-center gap-0.5 border-l border-border pl-1">
                                            <label
                                                className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-border"
                                                style={{ backgroundColor: b.color ?? "transparent" }}
                                                title="블록 컬러 선택"
                                            >
                                                <input
                                                    type="color"
                                                    value={b.color ?? "#533afd"}
                                                    onChange={(e) => update(b.id, { color: e.target.value })}
                                                    className="absolute inset-0 cursor-pointer opacity-0"
                                                />
                                                {!b.color && (
                                                    <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted">
                                                        <circle cx="10" cy="10" r="6" />
                                                    </svg>
                                                )}
                                            </label>
                                            {b.color && (
                                                <button
                                                    onClick={() => update(b.id, { color: undefined })}
                                                    className="rounded px-1 py-0.5 text-[10px] text-muted hover:bg-background-secondary"
                                                    title="기본 컬러로 되돌리기"
                                                >×</button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {renderBlock(b)}
                    </div>
                ))}
            </div>
        </>
    );
}
