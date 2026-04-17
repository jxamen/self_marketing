"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import {
    type OrdersListViewProps, STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator,
} from "./orders-list-shared";

export function OrdersTimeline({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    if (loading) {
        return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">로딩 중...</div>;
    }
    if (orders.length === 0) {
        return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">주문 내역이 없습니다</div>;
    }

    return (
        <div>
            <ol className="relative space-y-4 border-l-2 border-border pl-6">
                {orders.map((o) => (
                    <li key={o.id} className="relative">
                        <span className="absolute -left-[1.9rem] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-background" />
                        <Link href={`/client/orders/${o.id}`}
                            className="block rounded-xl border border-border bg-background p-5 transition-shadow hover:shadow-md">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                            {STATUS_LABELS[o.status] ?? o.status}
                                        </span>
                                        <span className="text-[12px] text-muted">#{o.id} · {formatOrderDate(o.createdAt)}</span>
                                    </div>
                                    <h3 className="mt-1.5 truncate text-[16px] font-semibold text-heading">{o.productTitle ?? `주문 #${o.id}`}</h3>
                                    {o.productType && <p className="mt-0.5 text-[12px] text-muted">{o.productType}</p>}
                                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-foreground-secondary">
                                        {o.keyword && <span>키워드: <span className="text-foreground">{o.keyword}</span></span>}
                                        {o.startDate && o.endDate && (
                                            <span>기간: <span className="text-foreground">{o.startDate} ~ {o.endDate}</span></span>
                                        )}
                                        <span>수량: <span className="tabular-nums text-foreground">{o.quantity.toLocaleString()}건</span></span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[18px] font-bold tabular-nums text-heading">{o.totalPrice.toLocaleString()}원</p>
                                    <p className="mt-0.5 text-[12px] tabular-nums text-muted">{o.unitPrice.toLocaleString()}원 × {o.quantity.toLocaleString()}</p>
                                </div>
                            </div>
                        </Link>
                    </li>
                ))}
            </ol>
            {pagination.total_pages > 1 && (
                <div className="mt-5 rounded-xl border border-border bg-background">
                    <OrdersPaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}
