"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Faq = {
    id: number;
    category: string | null;
    question: string;
    answer: string;
};

export function FaqReadList({ apiUrl, title, subtitle }: { apiUrl: string; title: string; subtitle?: string }) {
    const [rows, setRows] = useState<Faq[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [expanded, setExpanded] = useState<number | null>(null);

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

    // 카테고리별 그룹
    const grouped: Record<string, Faq[]> = {};
    for (const f of rows) {
        const key = f.category ?? "일반";
        (grouped[key] = grouped[key] ?? []).push(f);
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">{title}</h1>
                {subtitle && <p className="mt-1 text-[14px] text-foreground-secondary">{subtitle}</p>}
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background px-4 py-3">
                <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                    placeholder="질문/답변 검색..."
                    className="w-64 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                <button onClick={() => setSearch(searchInput)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
            </div>

            {loading ? (
                <div className="rounded-xl border border-border bg-background px-5 py-12 text-center text-[14px] text-muted">로딩 중...</div>
            ) : rows.length === 0 ? (
                <div className="rounded-xl border border-border bg-background px-5 py-12 text-center text-[14px] text-muted">FAQ가 없습니다</div>
            ) : (
                <div className="space-y-5">
                    {Object.entries(grouped).map(([cat, list]) => (
                        <div key={cat} className="rounded-xl border border-border bg-background">
                            <div className="border-b border-border px-5 py-3">
                                <h2 className="text-[15px] font-semibold text-heading">{cat}</h2>
                            </div>
                            <ul className="divide-y divide-border-light">
                                {list.map((f) => {
                                    const isOpen = expanded === f.id;
                                    return (
                                        <li key={f.id}>
                                            <button onClick={() => setExpanded(isOpen ? null : f.id)}
                                                className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-background-secondary">
                                                <span className="font-medium text-primary">Q.</span>
                                                <span className="flex-1 text-[14px] font-medium text-heading">{f.question}</span>
                                                <span className="text-muted">{isOpen ? "−" : "+"}</span>
                                            </button>
                                            {isOpen && (
                                                <div className="whitespace-pre-wrap border-t border-border-light bg-background-secondary/50 px-5 py-4 text-[14px] leading-relaxed text-foreground">
                                                    <span className="mr-2 font-medium text-primary">A.</span>{f.answer}
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
