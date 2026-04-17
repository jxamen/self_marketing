"use client";

import { useEffect, useState } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { apiFetch } from "@/lib/utils/api-client";
import { type FaqItem } from "./shared";

export function DashboardFaqs({ variant }: { variant: string }) {
    const [items, setItems] = useState<FaqItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [openId, setOpenId] = useState<number | null>(null);

    useEffect(() => {
        apiFetch("/api/v1/client/faqs?perPage=5")
            .then((r) => r.json() as Promise<{ data?: FaqItem[] }>)
            .then((json) => { if (json.data) setItems(json.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const Header = (
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-[15px] font-semibold text-heading">자주 묻는 질문</h2>
            <Link href="/faqs" className="text-[13px] text-primary hover:underline">전체 보기</Link>
        </div>
    );

    if (variant === "accordion") {
        return (
            <div className="rounded-xl border border-border bg-background">
                {Header}
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-6 text-center text-[13px] text-muted">로딩 중...</li>
                    ) : items.length === 0 ? (
                        <li className="px-5 py-6 text-center text-[13px] text-muted">등록된 FAQ가 없습니다</li>
                    ) : items.map((f) => {
                        const open = openId === f.id;
                        return (
                            <li key={f.id}>
                                <button onClick={() => setOpenId(open ? null : f.id)}
                                    className="flex w-full items-center gap-3 px-5 py-3 text-left text-[14px] transition-colors hover:bg-background-secondary">
                                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">Q</span>
                                    <span className="flex-1 truncate font-medium text-heading">{f.question}</span>
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
                                        className={`flex-shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}>
                                        <path d="M5 8L10 13L15 8" />
                                    </svg>
                                </button>
                                {open && (
                                    <div className="bg-background-secondary px-5 py-3 text-[13px] text-foreground-secondary whitespace-pre-wrap">
                                        {f.answer}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        );
    }

    if (variant === "grouped") {
        const groups = new Map<string, FaqItem[]>();
        for (const f of items) {
            const key = f.category ?? "기타";
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(f);
        }
        return (
            <div className="rounded-xl border border-border bg-background">
                {Header}
                <div className="space-y-4 p-5">
                    {loading ? (
                        <p className="text-center text-[13px] text-muted">로딩 중...</p>
                    ) : items.length === 0 ? (
                        <p className="text-center text-[13px] text-muted">등록된 FAQ가 없습니다</p>
                    ) : Array.from(groups.entries()).map(([cat, list]) => (
                        <div key={cat}>
                            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">{cat}</p>
                            <ul className="space-y-1.5">
                                {list.map((f) => (
                                    <li key={f.id}>
                                        <Link href="/faqs" className="flex items-center gap-2 text-[14px] text-foreground hover:text-primary">
                                            <span className="text-[13px] font-bold text-primary">Q.</span>
                                            <span className="truncate">{f.question}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // list (default)
    return (
        <div className="rounded-xl border border-border bg-background">
            {Header}
            <ul className="divide-y divide-border-light">
                {loading ? (
                    <li className="px-5 py-6 text-center text-[13px] text-muted">로딩 중...</li>
                ) : items.length === 0 ? (
                    <li className="px-5 py-6 text-center text-[13px] text-muted">등록된 FAQ가 없습니다</li>
                ) : items.map((f) => (
                    <li key={f.id}>
                        <Link href="/faqs" className="flex items-center gap-3 px-5 py-2.5 text-[14px] transition-colors hover:bg-background-secondary">
                            <span className="text-[13px] font-bold text-primary">Q.</span>
                            <span className="flex-1 truncate text-foreground">{f.question}</span>
                            {f.category && <span className="rounded bg-background-secondary px-2 py-0.5 text-[11px] text-muted">{f.category}</span>}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
