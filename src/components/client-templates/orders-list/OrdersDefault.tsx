"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import {
    type OrdersListViewProps, STATUS_LABELS, STATUS_STYLES, formatOrderDate, OrdersPaginator,
} from "./orders-list-shared";

export function OrdersDefault({ orders, pagination, loading, onPage }: OrdersListViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">키워드</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">기간</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">일수량</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총수량</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                            <th className="px-5 py-3 text-center font-medium text-foreground-secondary">주문일</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {loading ? (
                            <tr><td colSpan={9} className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan={9} className="px-5 py-12 text-center text-[14px] text-muted">주문 내역이 없습니다</td></tr>
                        ) : orders.map((o) => (
                            <tr key={o.id} className="cursor-pointer transition-colors hover:bg-background-secondary">
                                <td className="px-5 py-3 tabular-nums text-muted">{o.id}</td>
                                <td className="px-4 py-3">
                                    <Link href={`/client/orders/${o.id}`} className="font-medium text-heading hover:text-primary">
                                        {o.productTitle ?? `주문 #${o.id}`}
                                    </Link>
                                    {o.productType && <div className="text-[12px] text-muted">{o.productType}</div>}
                                </td>
                                <td className="px-4 py-3 text-foreground">{o.keyword ?? "-"}</td>
                                <td className="px-4 py-3 text-center tabular-nums">
                                    {o.startDate && o.endDate ? (
                                        <>
                                            <div className="text-foreground">{o.startDate} ~ {o.endDate}</div>
                                            <div className="text-[12px] text-muted">
                                                {(() => { const d = Math.ceil((new Date(o.endDate).getTime() - new Date(o.startDate).getTime()) / 86400000) + 1; return d > 0 ? `${d}일` : "-"; })()}
                                            </div>
                                        </>
                                    ) : <span className="text-muted">-</span>}
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums text-foreground">{o.dailyQty ? Number(o.dailyQty).toLocaleString() : "-"}</td>
                                <td className="px-4 py-3 text-right tabular-nums font-medium text-foreground">{o.quantity.toLocaleString()}</td>
                                <td className="px-4 py-3 text-right tabular-nums">
                                    <div className="font-medium text-heading">{o.totalPrice.toLocaleString()}원</div>
                                    <div className="text-[12px] text-muted">{o.unitPrice.toLocaleString()}원 × {o.quantity.toLocaleString()}</div>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                        {STATUS_LABELS[o.status] ?? o.status}
                                    </span>
                                </td>
                                <td className="px-5 py-3 text-center tabular-nums text-foreground">{formatOrderDate(o.createdAt)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <OrdersPaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}
