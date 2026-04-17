"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type PType = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    hasFulfillment: number;
    sortOrder: number;
    isActive: number;
};

type Props = {
    open: boolean;
    onClose: () => void;
};

export function ProductTypeModal({ open, onClose }: Props) {
    const [types, setTypes] = useState<PType[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [showAdd, setShowAdd] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const [form, setForm] = useState({
        code: "",
        name: "",
        description: "",
        hasFulfillment: 0,
        sortOrder: 0,
    });

    const fetchTypes = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch("/api/v1/hq/product-types");
            const json = await res.json() as { data?: PType[] };
            if (json.data) setTypes(json.data);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (open) fetchTypes();
    }, [open, fetchTypes]);

    const resetForm = () => {
        setForm({ code: "", name: "", description: "", hasFulfillment: 0, sortOrder: 0 });
        setEditingId(null);
        setShowAdd(false);
        setErrorMsg("");
    };

    const startEdit = (pt: PType) => {
        setEditingId(pt.id);
        setShowAdd(true);
        setForm({
            code: pt.code,
            name: pt.name,
            description: pt.description ?? "",
            hasFulfillment: pt.hasFulfillment,
            sortOrder: pt.sortOrder,
        });
        setErrorMsg("");
    };

    const handleSave = async () => {
        setErrorMsg("");
        if (!form.name.trim()) { setErrorMsg("이름을 입력하세요"); return; }

        try {
            if (editingId) {
                if (!form.code.trim()) { setErrorMsg("코드를 입력하세요"); return; }
                const res = await apiFetch(`/api/v1/hq/product-types/${editingId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        code: form.code.trim(),
                        name: form.name.trim(),
                        description: form.description.trim() || undefined,
                        hasFulfillment: form.hasFulfillment,
                        sortOrder: form.sortOrder,
                    }),
                });
                const json = await res.json() as { error?: { message?: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "수정 실패"); return; }
            } else {
                if (!form.code.trim()) { setErrorMsg("코드를 입력하세요"); return; }
                const res = await apiFetch("/api/v1/hq/product-types", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        code: form.code.trim(),
                        name: form.name.trim(),
                        description: form.description.trim() || undefined,
                        hasFulfillment: form.hasFulfillment,
                        sortOrder: form.sortOrder,
                    }),
                });
                const json = await res.json() as { error?: { message?: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "생성 실패"); return; }
            }
            resetForm();
            fetchTypes();
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        }
    };

    const handleToggleActive = async (id: number, isActive: number) => {
        const res = await apiFetch(`/api/v1/hq/product-types/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive }),
        });
        const json = await res.json() as { error?: { message?: string } };
        if (!res.ok) { alert(json.error?.message ?? "변경 실패"); return; }
        fetchTypes();
    };

    const handleDelete = async (id: number) => {
        if (!confirm("이 상품 유형을 삭제하시겠습니까? 복구 불가합니다.")) return;
        const res = await apiFetch(`/api/v1/hq/product-types/${id}`, { method: "DELETE" });
        const json = await res.json() as { error?: { message?: string } };
        if (!res.ok) {
            alert(json.error?.message ?? "삭제 실패");
            return;
        }
        fetchTypes();
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />

            <div className="relative z-10 w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <h2 className="text-[16px] font-semibold text-heading">상품 유형 관리</h2>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5" /></svg>
                    </button>
                </div>

                <div className="max-h-64 overflow-y-auto px-6 py-4">
                    {loading ? (
                        <p className="py-6 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : types.length === 0 ? (
                        <p className="py-6 text-center text-[14px] text-muted">등록된 상품 유형이 없습니다</p>
                    ) : (
                        <div className="space-y-0.5">
                            {types.map((pt) => (
                                <div key={pt.id} className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-background-secondary">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[14px] font-medium text-heading">{pt.name}</span>
                                        <span className="text-[14px] font-mono text-muted">{pt.code}</span>
                                        {pt.hasFulfillment === 1 && (
                                            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">실참여율</span>
                                        )}
                                        {pt.isActive === 0 && (
                                            <span className="rounded bg-muted/10 px-1.5 py-0.5 text-[10px] text-muted">비활성</span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => startEdit(pt)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">수정</button>
                                        {pt.isActive === 1 ? (
                                            <button onClick={() => handleToggleActive(pt.id, 0)} className="rounded px-2 py-1 text-[14px] text-warning hover:bg-warning/5">비활성</button>
                                        ) : (
                                            <button onClick={() => handleToggleActive(pt.id, 1)} className="rounded px-2 py-1 text-[14px] text-success hover:bg-success/5">활성화</button>
                                        )}
                                        <button onClick={() => handleDelete(pt.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {showAdd ? (
                    <div className="border-t border-border px-6 py-4">
                        <p className="mb-3 text-[14px] font-medium text-heading">
                            {editingId ? "상품 유형 수정" : "새 상품 유형"}
                        </p>
                        {errorMsg && <p className="mb-3 text-[14px] text-error">{errorMsg}</p>}
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">이름</label>
                                    <input type="text" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                                        placeholder="예: 블로그 리뷰" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">코드</label>
                                    <input type="text" value={form.code} onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
                                        placeholder="예: BLOG_REVIEW" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono outline-none focus:border-primary" />
                                    {editingId && (
                                        <p className="mt-1 text-[11px] text-muted">코드 변경 시 이 유형을 사용하는 모든 상품/설정에 자동 반영</p>
                                    )}
                                </div>
                                {editingId && (
                                    <div className="col-span-2">
                                        <label className="mb-1 block text-[14px] text-foreground-secondary">정렬순서</label>
                                        <input type="number" value={form.sortOrder} onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))}
                                            min={0} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary tabular-nums" />
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 text-[14px] text-foreground cursor-pointer">
                                    <input type="checkbox" checked={form.hasFulfillment === 1}
                                        onChange={(e) => setForm((prev) => ({ ...prev, hasFulfillment: e.target.checked ? 1 : 0 }))}
                                        className="h-4 w-4 rounded border-border" />
                                    실참여율 적용 (리워드형)
                                </label>
                            </div>
                        </div>
                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button onClick={resetForm} className="rounded-lg border border-border px-3 py-1.5 text-[14px] hover:bg-background-secondary">취소</button>
                            <button onClick={handleSave} className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                {editingId ? "수정" : "추가"}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="border-t border-border px-6 py-3">
                        <button onClick={() => { setShowAdd(true); setEditingId(null); }}
                            className="w-full rounded-lg border border-dashed border-border py-2 text-[14px] text-muted hover:border-primary hover:text-primary">
                            + 상품 유형 추가
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
