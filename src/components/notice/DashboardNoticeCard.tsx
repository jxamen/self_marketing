"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type Notice = {
    id: number;
    title: string;
    content: string;
    isPinned: number;
    publishedAt: string | null;
    createdAt: string;
};

type Props = {
    apiUrl: string;
    title: string;
    moreHref?: string;
    limit?: number;
    emptyLabel?: string;
    /** 주어지면 각 항목에 "복사" 버튼이 렌더됨 (POST {sourceId}) */
    copyEndpoint?: string;
    copyLabel?: string;
    copyConfirm?: string;
    copySuccessMsg?: string;
};

export function DashboardNoticeCard({
    apiUrl, title, moreHref, limit = 5, emptyLabel = "공지가 없습니다",
    copyEndpoint, copyLabel = "내 공지로 복사", copyConfirm, copySuccessMsg,
}: Props) {
    const [rows, setRows] = useState<Notice[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [copyingId, setCopyingId] = useState<number | null>(null);
    const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`${apiUrl}?page=1&perPage=${limit}`);
            const json = await res.json() as { data?: Notice[] };
            if (json.data) setRows(json.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [apiUrl, limit]);

    useEffect(() => { fetchList(); }, [fetchList]);

    const handleCopy = async (sourceId: number, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!copyEndpoint) return;
        if (!confirm(copyConfirm ?? "이 공지를 내 클라이언트용 공지로 복사할까요? (미발행 상태로 복사됩니다)")) return;
        setCopyingId(sourceId);
        setMsg(null);
        try {
            const res = await apiFetch(copyEndpoint, {
                method: "POST",
                body: JSON.stringify({ sourceId }),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                setMsg({ type: "error", text: json.error?.message ?? "복사 실패" });
                return;
            }
            setMsg({ type: "success", text: copySuccessMsg ?? "공지사항 관리 페이지에서 편집 후 발행하세요" });
            setTimeout(() => setMsg(null), 4000);
        } catch {
            setMsg({ type: "error", text: "네트워크 오류" });
        } finally {
            setCopyingId(null);
        }
    };

    const fmt = (iso: string) => {
        const d = new Date(iso);
        return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
    };

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="text-[15px] font-semibold text-heading">{title}</h2>
                {moreHref && <Link href={moreHref} className="text-[13px] text-primary hover:underline">전체 보기</Link>}
            </div>
            {msg && (
                <div className={`px-5 py-2 text-[13px] ${msg.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}>
                    {msg.text}
                </div>
            )}
            {loading ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">로딩 중...</p>
            ) : rows.length === 0 ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">{emptyLabel}</p>
            ) : (
                <ul className="divide-y divide-border-light">
                    {rows.map((n) => {
                        const isOpen = expanded === n.id;
                        return (
                            <li key={n.id}>
                                <div className="flex items-center gap-2 px-5 py-3 hover:bg-background-secondary">
                                    <button onClick={() => setExpanded(isOpen ? null : n.id)}
                                        className="flex flex-1 items-center gap-3 text-left">
                                        {n.isPinned ? <span className="text-primary">📌</span> : <span className="w-4" />}
                                        <span className="flex-1 truncate text-[14px] font-medium text-heading">{n.title}</span>
                                        <span className="text-[12px] tabular-nums text-muted">{fmt(n.publishedAt ?? n.createdAt)}</span>
                                    </button>
                                    {copyEndpoint && (
                                        <button onClick={(e) => handleCopy(n.id, e)} disabled={copyingId === n.id}
                                            className="shrink-0 rounded-lg border border-border bg-background px-2.5 py-1 text-[12px] text-foreground hover:bg-background-secondary disabled:opacity-50">
                                            {copyingId === n.id ? "복사 중..." : copyLabel}
                                        </button>
                                    )}
                                </div>
                                {isOpen && (
                                    <div className="whitespace-pre-wrap border-t border-border-light bg-background-secondary/50 px-5 py-3 text-[13px] leading-relaxed text-foreground">
                                        {n.content}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
