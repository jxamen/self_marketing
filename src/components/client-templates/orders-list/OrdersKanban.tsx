"use client";

import type { OrdersListViewProps } from "./orders-list-shared";
import { STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator } from "./orders-list-shared";

const COLS = ["pending", "reserved", "running", "completed"];

export function OrdersKanban({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    if (loading) return <Empty msg="로딩 중..." />;
    if (orders.length === 0) return <Empty msg="주문 내역이 없습니다" />;

    const grouped: Record<string, typeof orders> = {};
    COLS.forEach((c) => (grouped[c] = []));
    orders.forEach((o) => {
        const k = COLS.includes(o.status) ? o.status : "completed";
        grouped[k].push(o);
    });

    return (
        <div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                {COLS.map((col) => (
                    <div key={col} className="flex flex-col rounded-xl border border-border bg-background-secondary/40 p-3">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className={`rounded-md px-2.5 py-1 text-[12px] font-semibold ${STATUS_STYLES[col]}`}>{STATUS_LABELS[col]}</h3>
                            <span className="text-[12px] tabular-nums text-muted">{grouped[col].length}</span>
                        </div>
                        <div className="space-y-2">
                            {grouped[col].length === 0 ? (
                                <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted">없음</p>
                            ) : grouped[col].map((o) => (
                                <div key={o.id} className="rounded-lg border border-border bg-background p-3 shadow-sm">
                                    <p className="truncate text-[13px] font-medium text-heading">{o.productTitle ?? "-"}</p>
                                    {o.keyword && <p className="mt-0.5 truncate text-[11px] text-muted">{o.keyword}</p>}
                                    <div className="mt-2 flex items-center justify-between text-[12px]">
                                        <span className="tabular-nums text-muted">{formatOrderDate(o.createdAt)}</span>
                                        <span className="tabular-nums font-semibold text-foreground">{o.totalPrice.toLocaleString()}원</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            {pagination.total_pages > 1 && (
                <div className="mt-4 rounded-xl border border-border bg-background">
                    <OrdersPaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}

function Empty({ msg }: { msg: string }) {
    return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">{msg}</div>;
}
