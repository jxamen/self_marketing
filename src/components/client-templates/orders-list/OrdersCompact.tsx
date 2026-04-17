"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import {
    type OrdersListViewProps, STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator,
} from "./orders-list-shared";

export function OrdersCompact({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <ul className="divide-y divide-border-light">
                {loading ? (
                    <li className="px-5 py-10 text-center text-[14px] text-muted">로딩 중...</li>
                ) : orders.length === 0 ? (
                    <li className="px-5 py-10 text-center text-[14px] text-muted">주문 내역이 없습니다</li>
                ) : orders.map((o) => (
                    <li key={o.id}>
                        <Link href={`/client/orders/${o.id}`}
                            className="flex items-center gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-background-secondary">
                            <span className="w-14 tabular-nums text-muted">#{o.id}</span>
                            <span className="flex-1 truncate font-medium text-heading">{o.productTitle ?? `주문 #${o.id}`}</span>
                            {o.keyword && <span className="w-24 truncate text-[12px] text-foreground-secondary">{o.keyword}</span>}
                            <span className="w-24 text-right tabular-nums text-foreground">{o.totalPrice.toLocaleString()}원</span>
                            <span className={`w-12 rounded px-2 py-0.5 text-center text-[11px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                {STATUS_LABELS[o.status] ?? o.status}
                            </span>
                            <span className="w-20 text-right tabular-nums text-[12px] text-muted">{formatOrderDate(o.createdAt)}</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <OrdersPaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}
