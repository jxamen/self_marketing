"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { OrderDetailModal, useOrderDetailModal } from "@/components/common/OrderDetailModal";

const STATUS_LABELS: Record<string, string> = { pending: "대기", reserved: "예약", running: "진행", completed: "종료", canceled: "취소", refunded: "환불" };
const STATUS_STYLES: Record<string, string> = { pending: "bg-warning/10 text-warning", reserved: "bg-primary/10 text-primary", running: "bg-info/10 text-info", completed: "bg-success/10 text-success", canceled: "bg-muted/10 text-muted", refunded: "bg-error/10 text-error" };

type Order = {
    id: number; clientId: string; productTitle: string | null; productType: string | null;
    clientName: string | null; quantity: number; unitPrice: number; totalPrice: number;
    status: string; createdAt: string; startDate: string | null; endDate: string | null; dailyQty: string | null;
    keyword: string | null;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export default function DistributorOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", productType: "", dateFrom: "", dateTo: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [pTypes, setPTypes] = useState<{ code: string; name: string }[]>([]);
    const { orderId: detailOrderId, openOrderDetail, closeOrderDetail } = useOrderDetailModal();

    useEffect(() => {
        apiFetch("/api/v1/distributor/product-types")
            .then((r) => r.json() as Promise<{ data?: { code: string; name: string }[] }>)
            .then((json) => { if (json.data) setPTypes(json.data); })
            .catch(() => {});
    }, []);

    const fetchOrders = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.status) params.set("status", filters.status);
            if (filters.productType) params.set("productType", filters.productType);
            if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
            if (filters.dateTo) params.set("dateTo", filters.dateTo);
            if (filters.search) params.set("search", filters.search);
            const res = await apiFetch(`/api/v1/distributor/orders?${params}`);
            const json = await res.json() as { data?: Order[]; pagination?: Pagination };
            if (json.data) { setOrders(json.data); if (json.pagination) setPagination(json.pagination); }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [filters]);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">주문 관리</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">소속 클라이언트 주문을 관리합니다</p>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <select value={filters.productType} onChange={(e) => setFilters((prev) => ({ ...prev, productType: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상품 유형</option>
                    {pTypes.map((pt) => <option key={pt.code} value={pt.code}>{pt.name}</option>)}
                </select>
                <div className="flex items-center gap-1.5">
                    <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <span className="text-[14px] text-muted">~</span>
                    <input type="date" value={filters.dateTo} onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="클라이언트/상품/키워드 검색..."
                        onKeyDown={(e) => e.key === "Enter" && setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">클라이언트</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">키워드</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">기간</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">일수량</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총수량</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={10} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : orders.length === 0 ? (
                                <tr><td colSpan={10} className="px-5 py-12 text-center text-muted">주문이 없습니다</td></tr>
                            ) : orders.map((o) => (
                                <tr key={o.id} className="transition-colors hover:bg-background-secondary">
                                    <td className="px-5 py-3 tabular-nums text-muted">{o.id}</td>
                                    <td className="px-4 py-3 font-medium text-heading">{o.clientName ?? o.clientId}</td>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-heading">{o.productTitle ?? `#${o.id}`}</div>
                                        {o.productType && <div className="text-[12px] text-muted">{o.productType}</div>}
                                    </td>
                                    <td className="px-4 py-3 text-foreground">{o.keyword ?? "-"}</td>
                                    <td className="px-4 py-3 text-center tabular-nums">
                                        {o.startDate && o.endDate ? (
                                            <>
                                                <div className="text-foreground">{o.startDate} ~ {o.endDate}</div>
                                                <div className="text-[12px] text-muted">{(() => { const d = Math.ceil((new Date(o.endDate).getTime() - new Date(o.startDate).getTime()) / 86400000) + 1; return d > 0 ? `${d}일` : "-"; })()}</div>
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
                                        <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>{STATUS_LABELS[o.status] ?? o.status}</span>
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                        <button onClick={() => openOrderDetail(o.id)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상세</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}건</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchOrders(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchOrders(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            <OrderDetailModal orderId={detailOrderId} onClose={closeOrderDetail} onUpdated={() => fetchOrders(pagination.page)} apiPrefix="/api/v1/distributor" />
        </div>
    );
}
