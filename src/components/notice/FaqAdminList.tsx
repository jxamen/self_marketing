"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { FaqEditorModal, type FaqDraft } from "./FaqEditorModal";

type Faq = {
    id: number;
    category: string | null;
    question: string;
    answer: string;
    sortOrder: number;
    isPublished: number;
};

export function FaqAdminList({ apiUrl, title, subtitle }: { apiUrl: string; title: string; subtitle?: string }) {
    const [rows, setRows] = useState<Faq[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<FaqDraft | null>(null);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search) params.set("search", search);
            const res = await apiFetch(`${apiUrl}?${params}`);
            const json = await res.json() as { data?: Faq[] };
            if (json.data) setRows(json.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [apiUrl, search]);

    useEffect(() => { fetchList(); }, [fetchList]);

    const handleSubmit = async (draft: FaqDraft) => {
        const url = draft.id ? `${apiUrl}/${draft.id}` : apiUrl;
        const method = draft.id ? "PATCH" : "POST";
        const payload = {
            category: draft.category || null,
            question: draft.question, answer: draft.answer,
            sortOrder: draft.sortOrder, isPublished: draft.isPublished,
        };
        const res = await apiFetch(url, { method, body: JSON.stringify(payload) });
        if (!res.ok) {
            const json = await res.json() as { error?: { message: string } };
            throw new Error(json.error?.message ?? "저장 실패");
        }
        fetchList();
    };

    const handleDelete = async (id: number) => {
        if (!confirm("이 FAQ를 삭제하시겠습니까?")) return;
        const res = await apiFetch(`${apiUrl}/${id}`, { method: "DELETE" });
        if (res.ok) fetchList();
    };

    const openNew = () => { setEditing(null); setModalOpen(true); };
    const openEdit = (f: Faq) => {
        setEditing({ id: f.id, category: f.category ?? "", question: f.question, answer: f.answer, sortOrder: f.sortOrder, isPublished: !!f.isPublished });
        setModalOpen(true);
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">{title}</h1>
                    {subtitle && <p className="mt-1 text-[14px] text-foreground-secondary">{subtitle}</p>}
                </div>
                <button onClick={openNew}
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">+ 새 FAQ</button>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background px-4 py-3">
                <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                    placeholder="질문/답변 검색..."
                    className="w-64 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                <button onClick={() => setSearch(searchInput)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">순서</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">분류</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">질문</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">발행</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={5} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : rows.length === 0 ? (
                                <tr><td colSpan={5} className="px-5 py-12 text-center text-muted">FAQ가 없습니다</td></tr>
                            ) : rows.map((f) => (
                                <tr key={f.id} className="hover:bg-background-secondary">
                                    <td className="px-5 py-3 tabular-nums text-muted">{f.sortOrder}</td>
                                    <td className="px-4 py-3 text-foreground">{f.category ?? "-"}</td>
                                    <td className="px-4 py-3">
                                        <button onClick={() => openEdit(f)} className="text-left font-medium text-heading hover:text-primary">
                                            {f.question}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${f.isPublished ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                                            {f.isPublished ? "발행" : "미발행"}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                        <button onClick={() => openEdit(f)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">수정</button>
                                        <button onClick={() => handleDelete(f.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <FaqEditorModal open={modalOpen} initial={editing} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} />
        </div>
    );
}
