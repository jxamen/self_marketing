"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type Faq = {
    id: number;
    category: string | null;
    question: string;
    answer: string;
    isPublished?: number;
};

type Props = {
    apiUrl: string;
    title: string;
    subtitle?: string;
    moreHref?: string;
    limit?: number;
    emptyLabel?: string;
    showPublishBadge?: boolean;
};

/** 단순 FAQ 미리보기 카드 (Q/A 펼침). 총판 대시보드에서 "내 FAQ" 표시용 */
export function DashboardFaqCard({ apiUrl, title, subtitle, moreHref, limit = 5, emptyLabel = "FAQ가 없습니다", showPublishBadge = false }: Props) {
    const [rows, setRows] = useState<Faq[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<number | null>(null);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch(apiUrl);
            const json = await res.json() as { data?: Faq[] };
            if (json.data) setRows(json.data.slice(0, limit));
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [apiUrl, limit]);

    useEffect(() => { fetchList(); }, [fetchList]);

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[15px] font-semibold text-heading">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-[12px] text-muted">{subtitle}</p>}
                </div>
                {moreHref && <Link href={moreHref} className="text-[13px] text-primary hover:underline">전체 보기</Link>}
            </div>
            {loading ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">로딩 중...</p>
            ) : rows.length === 0 ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">{emptyLabel}</p>
            ) : (
                <ul className="divide-y divide-border-light">
                    {rows.map((f) => {
                        const isOpen = expanded === f.id;
                        return (
                            <li key={f.id}>
                                <button onClick={() => setExpanded(isOpen ? null : f.id)}
                                    className="flex w-full items-center gap-2 px-5 py-3 text-left hover:bg-background-secondary">
                                    <span className="font-medium text-primary">Q.</span>
                                    <span className="flex-1 truncate text-[14px] font-medium text-heading">{f.question}</span>
                                    {f.category && <span className="rounded-full bg-muted/10 px-2 py-0.5 text-[11px] text-muted">{f.category}</span>}
                                    {showPublishBadge && f.isPublished === 0 && (
                                        <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-semibold text-warning">미발행</span>
                                    )}
                                </button>
                                {isOpen && (
                                    <div className="whitespace-pre-wrap border-t border-border-light bg-background-secondary/50 px-5 py-3 text-[13px] leading-relaxed text-foreground">
                                        <span className="mr-1 font-medium text-primary">A.</span>{f.answer}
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
