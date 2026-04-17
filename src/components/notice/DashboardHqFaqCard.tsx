"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Faq = {
    id: number;
    category: string | null;
    question: string;
    answer: string;
};

/** 총판 대시보드 전용: 본사 FAQ 샘플 목록 + "내 FAQ로 복사" 버튼 */
export function DashboardHqFaqCard({ limit = 5 }: { limit?: number }) {
    const [rows, setRows] = useState<Faq[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [copyingId, setCopyingId] = useState<number | null>(null);
    const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch("/api/v1/distributor/hq-faqs");
            const json = await res.json() as { data?: Faq[] };
            if (json.data) setRows(json.data.slice(0, limit));
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [limit]);

    useEffect(() => { fetchList(); }, [fetchList]);

    const handleCopy = async (sourceId: number) => {
        if (!confirm("이 샘플을 내 클라이언트용 FAQ로 복사할까요? (미발행 상태로 복사됩니다)")) return;
        setCopyingId(sourceId);
        setMsg(null);
        try {
            const res = await apiFetch("/api/v1/distributor/faqs/copy", {
                method: "POST",
                body: JSON.stringify({ sourceId }),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                setMsg({ type: "error", text: json.error?.message ?? "복사 실패" });
                return;
            }
            setMsg({ type: "success", text: "FAQ 관리 페이지에서 편집 후 발행하세요" });
            setTimeout(() => setMsg(null), 4000);
        } catch {
            setMsg({ type: "error", text: "네트워크 오류" });
        } finally {
            setCopyingId(null);
        }
    };

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[15px] font-semibold text-heading">본사 FAQ 샘플</h2>
                    <p className="mt-0.5 text-[12px] text-muted">참고용 — 복사 후 내 브랜드 톤으로 편집해서 발행하세요</p>
                </div>
            </div>
            {msg && (
                <div className={`px-5 py-2 text-[13px] ${msg.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}>
                    {msg.text}
                </div>
            )}
            {loading ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">로딩 중...</p>
            ) : rows.length === 0 ? (
                <p className="px-5 py-8 text-center text-[14px] text-muted">본사에서 제공하는 샘플이 없습니다</p>
            ) : (
                <ul className="divide-y divide-border-light">
                    {rows.map((f) => {
                        const isOpen = expanded === f.id;
                        return (
                            <li key={f.id}>
                                <div className="flex items-center gap-2 px-5 py-3 hover:bg-background-secondary">
                                    <button onClick={() => setExpanded(isOpen ? null : f.id)}
                                        className="flex flex-1 items-center gap-2 text-left">
                                        <span className="font-medium text-primary">Q.</span>
                                        <span className="flex-1 truncate text-[14px] font-medium text-heading">{f.question}</span>
                                        {f.category && <span className="rounded-full bg-muted/10 px-2 py-0.5 text-[11px] text-muted">{f.category}</span>}
                                    </button>
                                    <button onClick={() => handleCopy(f.id)} disabled={copyingId === f.id}
                                        className="shrink-0 rounded-lg border border-border bg-background px-2.5 py-1 text-[12px] text-foreground hover:bg-background-secondary disabled:opacity-50">
                                        {copyingId === f.id ? "복사 중..." : "내 FAQ에 복사"}
                                    </button>
                                </div>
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
