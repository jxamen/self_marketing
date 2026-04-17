"use client";

import type { OrdersListViewProps } from "./orders-list-shared";
import { STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator } from "./orders-list-shared";

export function OrdersStripe({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="divide-y divide-border-light">
                {loading ? (
                    <p className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</p>
                ) : orders.length === 0 ? (
                    <p className="px-5 py-12 text-center text-[14px] text-muted">주문 내역이 없습니다</p>
                ) : orders.map((o) => (
                    <div key={o.id} className="flex items-center gap-3 px-5 py-2 hover:bg-background-secondary">
                        <span className={`rounded-sm px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                        <span className="w-12 text-right text-[11px] tabular-nums text-muted">#{o.id}</span>
                        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-heading">{o.productTitle ?? "-"}</span>
                        <span className="hidden text-[11px] text-muted md:inline">{o.productType ?? "-"}</span>
                        <span className="w-20 text-right text-[11px] tabular-nums text-muted">{o.quantity.toLocaleString()}건</span>
                        <span className="w-24 text-right text-[12px] font-semibold tabular-nums text-foreground">{o.totalPrice.toLocaleString()}원</span>
                        <span className="hidden w-20 text-right text-[11px] tabular-nums text-muted lg:inline">{formatOrderDate(o.createdAt)}</span>
                    </div>
                ))}
            </div>
            <OrdersPaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}
