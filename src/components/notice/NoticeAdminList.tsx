"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { NoticeEditorModal, type NoticeDraft } from "./NoticeEditorModal";

type Notice = {
    id: number;
    title: string;
    content: string;
    isPinned: number;
    isPublished: number;
    publishedAt: string | null;
    createdAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export function NoticeAdminList({ apiUrl, title, subtitle }: { apiUrl: string; title: string; subtitle?: string }) {
    const [rows, setRows] = useState<Notice[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<NoticeDraft | null>(null);

    const fetchList = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (search) params.set("search", search);
            const res = await apiFetch(`${apiUrl}?${params}`);
            const json = await res.json() as { data?: Notice[]; pagination?: Pagination };
            if (json.data) {
                setRows(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [apiUrl, search]);

    useEffect(() => { fetchList(); }, [fetchList]);

    const handleSubmit = async (draft: NoticeDraft) => {
        const url = draft.id ? `${apiUrl}/${draft.id}` : apiUrl;
        const method = draft.id ? "PATCH" : "POST";
        const res = await apiFetch(url, { method, body: JSON.stringify(draft) });
        if (!res.ok) {
            const json = await res.json() as { error?: { message: string } };
            throw new Error(json.error?.message ?? "저장 실패");
        }
        fetchList(pagination.page);
    };

    const handleDelete = async (id: number) => {
        if (!confirm("이 공지를 삭제하시겠습니까?")) return;
        const res = await apiFetch(`${apiUrl}/${id}`, { method: "DELETE" });
        if (res.ok) fetchList(pagination.page);
    };

    const openNew = () => { setEditing(null); setModalOpen(true); };
    const openEdit = (n: Notice) => {
        setEditing({ id: n.id, title: n.title, content: n.content, isPinned: !!n.isPinned, isPublished: !!n.isPublished });
        setModalOpen(true);
    };

    const fmt = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">{title}</h1>
                    {subtitle && <p className="mt-1 text-[14px] text-foreground-secondary">{subtitle}</p>}
                </div>
                <button onClick={openNew}
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">+ 새 공지</button>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background px-4 py-3">
                <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                    placeholder="제목/내용 검색..."
                    className="w-64 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                <button onClick={() => setSearch(searchInput)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">제목</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">고정</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">발행</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">작성일</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : rows.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">공지가 없습니다</td></tr>
                            ) : rows.map((n) => (
                                <tr key={n.id} className="hover:bg-background-secondary">
                                    <td className="px-5 py-3 tabular-nums text-muted">{n.id}</td>
                                    <td className="px-4 py-3">
                                        <button onClick={() => openEdit(n)} className="text-left font-medium text-heading hover:text-primary">
                                            {n.title}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-center">{n.isPinned ? "📌" : "-"}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${n.isPublished ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                                            {n.isPublished ? "발행" : "미발행"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center tabular-nums text-foreground-secondary">{fmt(n.createdAt)}</td>
                                    <td className="px-5 py-3 text-center">
                                        <button onClick={() => openEdit(n)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">수정</button>
                                        <button onClick={() => handleDelete(n.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}건</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchList(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] disabled:opacity-40">이전</button>
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchList(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            <NoticeEditorModal open={modalOpen} initial={editing} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} />
        </div>
    );
}
