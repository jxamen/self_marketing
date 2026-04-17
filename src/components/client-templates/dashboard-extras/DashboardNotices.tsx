"use client";

import { useEffect, useState } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { apiFetch } from "@/lib/utils/api-client";
import { type NoticeItem, formatShortDate } from "./shared";

/**
 * 대시보드 공지사항 섹션. variant 로 시각 스타일 분기.
 * 공지 클릭 시 모달로 본문 표시, "전체 보기" 만 /notices 페이지 이동.
 */
export function DashboardNotices({ variant }: { variant: string }) {
    const [items, setItems] = useState<NoticeItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState<NoticeItem | null>(null);

    useEffect(() => {
        apiFetch("/api/v1/client/notices?perPage=5")
            .then((r) => r.json() as Promise<{ data?: NoticeItem[] }>)
            .then((json) => { if (json.data) setItems(json.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const Header = (
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-[15px] font-semibold text-heading">공지사항</h2>
            <Link href="/notices" className="text-[13px] text-primary hover:underline">전체 보기</Link>
        </div>
    );

    const Body = (() => {
        if (variant === "card") {
            const latest = items[0];
            return (
                <div className="rounded-xl border border-border bg-background">
                    {Header}
                    <div className="p-5">
                        {loading ? (
                            <p className="text-[14px] text-muted">로딩 중...</p>
                        ) : !latest ? (
                            <p className="text-[14px] text-muted">공지가 없습니다</p>
                        ) : (
                            <>
                                <button type="button" onClick={() => setActive(latest)}
                                    className="block w-full rounded-xl bg-primary/5 p-5 text-left transition-colors hover:bg-primary/10">
                                    <div className="flex items-center gap-2 text-[12px] text-primary">
                                        <span className="rounded-full bg-primary/20 px-2 py-0.5 font-semibold">NEW</span>
                                        <span className="tabular-nums">{formatShortDate(latest.publishedAt ?? latest.createdAt)}</span>
                                    </div>
                                    <p className="mt-2 text-[16px] font-semibold text-heading">{latest.title}</p>
                                </button>
                                {items.slice(1).length > 0 && (
                                    <ul className="mt-3 space-y-1.5">
                                        {items.slice(1).map((n) => (
                                            <li key={n.id}>
                                                <button type="button" onClick={() => setActive(n)}
                                                    className="flex w-full items-center justify-between text-left text-[13px] hover:text-primary">
                                                    <span className="truncate text-foreground-secondary">{n.title}</span>
                                                    <span className="ml-3 tabular-nums text-muted">{formatShortDate(n.publishedAt ?? n.createdAt)}</span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </>
                        )}
                    </div>
                </div>
            );
        }

        if (variant === "compact") {
            const latest = items[0];
            return (
                <div className="rounded-xl border border-primary/20 bg-primary/5 px-5 py-3">
                    <div className="flex items-center gap-3 text-[14px]">
                        <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">공지</span>
                        {loading ? (
                            <span className="text-muted">로딩 중...</span>
                        ) : !latest ? (
                            <span className="text-muted">공지가 없습니다</span>
                        ) : (
                            <>
                                <button type="button" onClick={() => setActive(latest)}
                                    className="flex-1 truncate text-left font-medium text-heading hover:text-primary">
                                    {latest.title}
                                </button>
                                <span className="tabular-nums text-[12px] text-muted">{formatShortDate(latest.publishedAt ?? latest.createdAt)}</span>
                                <Link href="/notices" className="text-[12px] text-primary hover:underline">전체 →</Link>
                            </>
                        )}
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
                        <li className="px-5 py-6 text-center text-[13px] text-muted">공지가 없습니다</li>
                    ) : items.map((n) => (
                        <li key={n.id}>
                            <button type="button" onClick={() => setActive(n)}
                                className="flex w-full items-center gap-3 px-5 py-2.5 text-left text-[14px] transition-colors hover:bg-background-secondary">
                                {!!n.isPinned && <span className="rounded bg-warning/10 px-1.5 py-0.5 text-[11px] font-semibold text-warning">고정</span>}
                                <span className="flex-1 truncate text-foreground">{n.title}</span>
                                <span className="tabular-nums text-[12px] text-muted">{formatShortDate(n.publishedAt ?? n.createdAt)}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        );
    })();

    return (
        <>
            {Body}
            {active && <NoticeModal notice={active} onClose={() => setActive(null)} />}
        </>
    );
}

function NoticeModal({ notice, onClose }: { notice: NoticeItem; onClose: () => void }) {
    const [content, setContent] = useState<string | null>(notice.content ?? null);
    const [loading, setLoading] = useState(!notice.content);

    useEffect(() => {
        if (notice.content) return;
        apiFetch(`/api/v1/client/notices/${notice.id}`)
            .then((r) => r.json() as Promise<{ data?: { content: string } }>)
            .then((json) => { if (json.data) setContent(json.data.content); })
            .catch(() => setContent(""))
            .finally(() => setLoading(false));
    }, [notice]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                    <div className="min-w-0">
                        <p className="text-[12px] tabular-nums text-muted">{formatShortDate(notice.publishedAt ?? notice.createdAt)}</p>
                        <h2 className="mt-0.5 truncate text-[17px] font-semibold text-heading">{notice.title}</h2>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground" aria-label="닫기">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M5 5l10 10M15 5l-10 10" />
                        </svg>
                    </button>
                </div>
                <div className="max-h-[60vh] overflow-y-auto px-6 py-5">
                    {loading ? (
                        <p className="text-[14px] text-muted">로딩 중...</p>
                    ) : (
                        <div className="whitespace-pre-wrap text-[14px] leading-relaxed text-foreground">{content || "내용이 없습니다."}</div>
                    )}
                </div>
                <div className="flex justify-end border-t border-border px-6 py-3">
                    <button onClick={onClose} className="rounded-md border border-border px-4 py-1.5 text-[13px] hover:bg-background-secondary">닫기</button>
                </div>
            </div>
        </div>
    );
}
