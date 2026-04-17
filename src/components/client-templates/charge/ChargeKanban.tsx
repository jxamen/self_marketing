"use client";

import { type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, ChargePaginator } from "./charge-shared";

const COLS = ["pending", "processing", "approved", "canceled"];

export function ChargeKanban({ charges, pagination, loading, onPage }: ChargeViewProps) {
    if (loading) return <Empty msg="로딩 중..." />;
    if (charges.length === 0) return <Empty msg="충전 요청이 없습니다" />;

    const grouped: Record<string, typeof charges> = {};
    COLS.forEach((c) => (grouped[c] = []));
    charges.forEach((c) => {
        const k = COLS.includes(c.status) ? c.status : "canceled";
        grouped[k].push(c);
    });

    return (
        <div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                {COLS.map((col) => {
                    const st = STATUS_LABELS[col];
                    return (
                        <div key={col} className="flex flex-col rounded-xl border border-border bg-background-secondary/40 p-3">
                            <div className="mb-3 flex items-center justify-between">
                                <span className={`rounded-md px-2.5 py-1 text-[12px] font-semibold ${st.className}`}>{st.label}</span>
                                <span className="text-[12px] tabular-nums text-muted">{grouped[col].length}</span>
                            </div>
                            <div className="space-y-2">
                                {grouped[col].length === 0 ? (
                                    <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted">없음</p>
                                ) : grouped[col].map((c) => (
                                    <div key={c.id} className="rounded-lg border border-border bg-background p-3 shadow-sm">
                                        <p className="text-[14px] font-bold tabular-nums text-heading">{formatAmt(c.supplyAmount)}</p>
                                        <p className="text-[11px] tabular-nums text-muted">VAT {formatAmt(c.vatAmount)}</p>
                                        {c.memo && <p className="mt-1 truncate text-[12px] text-foreground-secondary">{c.memo}</p>}
                                        <p className="mt-2 text-[11px] tabular-nums text-muted">{formatDate(c.createdAt)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
            {pagination.total_pages > 1 && (
                <div className="mt-4 rounded-xl border border-border bg-background">
                    <ChargePaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}

function Empty({ msg }: { msg: string }) {
    return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">{msg}</div>;
}
