"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Notice = {
    id: number;
    title: string;
    content: string;
    isPinned: number;
    publishedAt: string | null;
    createdAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export function NoticeReadList({ apiUrl, title, subtitle }: { apiUrl: string; title: string; subtitle?: string }) {
    const [rows, setRows] = useState<Notice[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<number | null>(null);

    const fetchList = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const res = await apiFetch(`${apiUrl}?page=${page}&perPage=20`);
            const json = await res.json() as { data?: Notice[]; pagination?: Pagination };
            if (json.data) {
                setRows(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [apiUrl]);

    useEffect(() => { fetchList(); }, [fetchList]);

    const fmt = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">{title}</h1>
                {subtitle && <p className="mt-1 text-[14px] text-foreground-secondary">{subtitle}</p>}
            </div>

            <div className="rounded-xl border border-border bg-background">
                {loading ? (
                    <p className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</p>
                ) : rows.length === 0 ? (
                    <p className="px-5 py-12 text-center text-[14px] text-muted">공지가 없습니다</p>
                ) : (
                    <ul className="divide-y divide-border-light">
                        {rows.map((n) => {
                            const isOpen = expanded === n.id;
                            return (
                                <li key={n.id}>
                                    <button onClick={() => setExpanded(isOpen ? null : n.id)}
                                        className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-background-secondary">
                                        {n.isPinned ? <span className="text-primary">📌</span> : <span className="w-4" />}
                                        <span className="flex-1 font-medium text-heading">{n.title}</span>
                                        <span className="text-[13px] tabular-nums text-muted">{fmt(n.publishedAt ?? n.createdAt)}</span>
                                    </button>
                                    {isOpen && (
                                        <div className="whitespace-pre-wrap border-t border-border-light bg-background-secondary/50 px-5 py-4 text-[14px] leading-relaxed text-foreground">
                                            {n.content}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}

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
        </div>
    );
}
