"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { PRODUCT_TYPE_LABELS } from "./ProductForm";

type PType = {
    id: number;
    code: string;
    name: string;
    isActive: number;
};

type SubType = {
    id: number;
    productType: string;
    code: string;
    name: string;
    description: string | null;
    sortOrder: number;
    isActive: number;
};

type Props = {
    open: boolean;
    onClose: () => void;
};

export function SubTypeModal({ open, onClose }: Props) {
    const [pTypes, setPTypes] = useState<PType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterType, setFilterType] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [showAdd, setShowAdd] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const [form, setForm] = useState({
        productType: "",
        code: "",
        name: "",
        description: "",
        sortOrder: 0,
    });

    const fetchSubTypes = useCallback(async () => {
        setLoading(true);
        try {
            const [ptRes, stRes] = await Promise.all([
                apiFetch("/api/v1/hq/product-types"),
                apiFetch(`/api/v1/hq/sub-types${filterType ? `?productType=${filterType}` : ""}`),
            ]);
            const ptJson = await ptRes.json() as { data?: PType[] };
            const stJson = await stRes.json() as { data?: SubType[] };
            if (ptJson.data) setPTypes(ptJson.data);
            if (stJson.data) setSubTypes(stJson.data);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    }, [filterType]);

    useEffect(() => {
        if (open) fetchSubTypes();
    }, [open, fetchSubTypes]);

    const resetForm = () => {
        setForm({ productType: "", code: "", name: "", description: "", sortOrder: 0 });
        setEditingId(null);
        setShowAdd(false);
        setErrorMsg("");
    };

    const startEdit = (sub: SubType) => {
        setEditingId(sub.id);
        setShowAdd(true);
        setForm({
            productType: sub.productType,
            code: sub.code,
            name: sub.name,
            description: sub.description ?? "",
            sortOrder: sub.sortOrder,
        });
        setErrorMsg("");
    };

    const handleSave = async () => {
        setErrorMsg("");
        if (!form.name.trim()) { setErrorMsg("이름을 입력하세요"); return; }

        try {
            if (editingId) {
                if (!form.code.trim()) { setErrorMsg("코드를 입력하세요"); return; }
                const res = await apiFetch(`/api/v1/hq/sub-types/${editingId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        code: form.code.trim(),
                        name: form.name.trim(),
                        description: form.description.trim() || undefined,
                        sortOrder: form.sortOrder,
                    }),
                });
                const json = await res.json() as { error?: { message?: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "수정 실패"); return; }
            } else {
                if (!form.productType) { setErrorMsg("상품 유형을 선택하세요"); return; }
                if (!form.code.trim()) { setErrorMsg("코드를 입력하세요"); return; }
                const res = await apiFetch("/api/v1/hq/sub-types", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        productType: form.productType,
                        code: form.code.trim(),
                        name: form.name.trim(),
                        description: form.description.trim() || undefined,
                        sortOrder: form.sortOrder,
                    }),
                });
                const json = await res.json() as { error?: { message?: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "생성 실패"); return; }
            }
            resetForm();
            fetchSubTypes();
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        }
    };

    const handleToggleActive = async (id: number, isActive: number) => {
        const res = await apiFetch(`/api/v1/hq/sub-types/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive }),
        });
        const json = await res.json() as { error?: { message?: string } };
        if (!res.ok) { alert(json.error?.message ?? "변경 실패"); return; }
        fetchSubTypes();
    };

    const handleDelete = async (id: number) => {
        if (!confirm("이 세부 유형을 삭제하시겠습니까? 복구 불가합니다.")) return;
        const res = await apiFetch(`/api/v1/hq/sub-types/${id}`, { method: "DELETE" });
        const json = await res.json() as { error?: { message?: string } };
        if (!res.ok) {
            alert(json.error?.message ?? "삭제 실패");
            return;
        }
        fetchSubTypes();
    };

    if (!open) return null;

    const activePTypes = pTypes.filter((p) => p.isActive === 1);
    const grouped = activePTypes.reduce((acc, pt) => {
        acc[pt.code] = subTypes.filter((s) => s.productType === pt.code);
        return acc;
    }, {} as Record<string, SubType[]>);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />

            <div className="relative z-10 w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-background shadow-xl">
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <h2 className="text-[16px] font-semibold text-heading">세부 유형 관리</h2>
                    <div className="flex items-center gap-3">
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[14px] text-foreground outline-none"
                        >
                            <option value="">전체</option>
                            {pTypes.filter((p) => p.isActive === 1).map((pt) => (
                                <option key={pt.code} value={pt.code}>{pt.name}</option>
                            ))}
                        </select>
                        <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5" /></svg>
                        </button>
                    </div>
                </div>

                {/* 목록 */}
                <div className="max-h-[60vh] overflow-y-auto px-6 py-4">
                    {loading ? (
                        <p className="py-6 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : (
                        Object.entries(grouped).map(([pt, items]) => {
                            if (filterType && pt !== filterType) return null;
                            if (items.length === 0 && filterType !== pt) return null;
                            return (
                                <div key={pt} className="mb-4 last:mb-0">
                                    <p className="mb-1.5 text-[14px] font-medium text-muted uppercase">
                                        {activePTypes.find((p) => p.code === pt)?.name ?? PRODUCT_TYPE_LABELS[pt] ?? pt}
                                    </p>
                                    {items.length === 0 ? (
                                        <p className="py-2 text-[14px] text-muted">등록된 세부 유형이 없습니다</p>
                                    ) : (
                                        <div className="space-y-0.5">
                                            {items.map((sub) => (
                                                <div key={sub.id} className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-background-secondary">
                                                    <div>
                                                        <span className="text-[14px] font-medium text-heading">{sub.name}</span>
                                                        <span className="ml-2 text-[14px] font-mono text-muted">{sub.code}</span>
                                                        {sub.isActive === 0 && (
                                                            <span className="ml-2 rounded bg-muted/10 px-1.5 py-0.5 text-[10px] text-muted">비활성</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button onClick={() => startEdit(sub)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">수정</button>
                                                        {sub.isActive === 1 ? (
                                                            <button onClick={() => handleToggleActive(sub.id, 0)} className="rounded px-2 py-1 text-[14px] text-warning hover:bg-warning/5">비활성</button>
                                                        ) : (
                                                            <button onClick={() => handleToggleActive(sub.id, 1)} className="rounded px-2 py-1 text-[14px] text-success hover:bg-success/5">활성화</button>
                                                        )}
                                                        <button onClick={() => handleDelete(sub.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* 추가/수정 폼 */}
                {showAdd ? (
                    <div className="border-t border-border px-6 py-4">
                        <p className="mb-3 text-[14px] font-medium text-heading">
                            {editingId ? "세부 유형 수정" : "새 세부 유형"}
                        </p>
                        {errorMsg && <p className="mb-3 text-[14px] text-error">{errorMsg}</p>}
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                {!editingId ? (
                                    <div>
                                        <label className="mb-1 block text-[14px] text-foreground-secondary">상품 유형</label>
                                        <select
                                            value={form.productType}
                                            onChange={(e) => setForm((prev) => ({ ...prev, productType: e.target.value }))}
                                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary"
                                        >
                                            <option value="">선택</option>
                                            {activePTypes.map((pt) => (
                                                <option key={pt.code} value={pt.code}>{pt.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                ) : (
                                    <div>
                                        <label className="mb-1 block text-[14px] text-foreground-secondary">상품 유형</label>
                                        <input type="text" value={activePTypes.find((p) => p.code === form.productType)?.name ?? form.productType} disabled
                                            className="w-full rounded-lg border border-border bg-background-secondary px-3 py-2 text-[14px] text-muted" />
                                    </div>
                                )}
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">코드</label>
                                    <input
                                        type="text"
                                        value={form.code}
                                        onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
                                        placeholder="예: AI_BLOG"
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono outline-none focus:border-primary"
                                    />
                                    {editingId && (
                                        <p className="mt-1 text-[11px] text-muted">코드 변경 시 이 세부유형을 사용하는 상품/매체설정에 자동 반영</p>
                                    )}
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div className="col-span-2">
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">이름</label>
                                    <input type="text" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="예: AI 배포" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">정렬</label>
                                    <input type="number" value={form.sortOrder} onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))} min={0} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary tabular-nums" />
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button onClick={resetForm} className="rounded-lg border border-border px-3 py-1.5 text-[14px] hover:bg-background-secondary">취소</button>
                            <button onClick={handleSave} className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">{editingId ? "수정" : "추가"}</button>
                        </div>
                    </div>
                ) : (
                    <div className="border-t border-border px-6 py-3">
                        <button onClick={() => { setShowAdd(true); setEditingId(null); }} className="w-full rounded-lg border border-dashed border-border py-2 text-[14px] text-muted hover:border-primary hover:text-primary">
                            + 세부 유형 추가
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
