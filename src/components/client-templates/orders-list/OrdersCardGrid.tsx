"use client";

import type { OrdersListViewProps } from "./orders-list-shared";
import { STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator } from "./orders-list-shared";

export function OrdersCardGrid({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    return (
        <div>
            {loading ? (
                <Empty msg="로딩 중..." />
            ) : orders.length === 0 ? (
                <Empty msg="주문 내역이 없습니다" />
            ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {orders.map((o) => (
                        <div key={o.id} className="rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-md">
                            <div className="mb-2 flex items-center justify-between">
                                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                                <span className="text-[12px] tabular-nums text-muted">#{o.id}</span>
                            </div>
                            <h3 className="truncate text-[15px] font-semibold text-heading">{o.productTitle ?? "-"}</h3>
                            <p className="text-[12px] text-muted">{o.productType ?? "-"}</p>
                            {o.keyword && <p className="mt-1 truncate text-[12px] text-foreground-secondary">키워드: {o.keyword}</p>}
                            <dl className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                                <div>
                                    <dt className="text-muted">수량</dt>
                                    <dd className="tabular-nums font-medium text-foreground">{o.quantity.toLocaleString()}건</dd>
                                </div>
                                <div className="text-right">
                                    <dt className="text-muted">총액</dt>
                                    <dd className="tabular-nums font-semibold text-heading">{o.totalPrice.toLocaleString()}원</dd>
                                </div>
                            </dl>
                            <div className="mt-3 border-t border-border-light pt-2 text-[11px] tabular-nums text-muted">
                                {formatOrderDate(o.createdAt)}
                                {o.startDate && o.endDate && <> · {formatOrderDate(o.startDate)} ~ {formatOrderDate(o.endDate)}</>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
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
