"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { OrdersDefault } from "@/components/client-templates/orders-list/OrdersDefault";
import { OrdersTimeline } from "@/components/client-templates/orders-list/OrdersTimeline";
import { OrdersCompact } from "@/components/client-templates/orders-list/OrdersCompact";
import { OrdersKanban } from "@/components/client-templates/orders-list/OrdersKanban";
import { OrdersCardGrid } from "@/components/client-templates/orders-list/OrdersCardGrid";
import { OrdersStripe } from "@/components/client-templates/orders-list/OrdersStripe";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import { STATUS_LABELS, type OrdersListItem, type OrdersListPagination } from "@/components/client-templates/orders-list/orders-list-shared";

type Order = OrdersListItem;
type Pagination = OrdersListPagination;

export default function ClientOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", productType: "", dateFrom: "", dateTo: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [pTypes, setPTypes] = useState<{ code: string; name: string }[]>([]);
    const templates = useClientTemplates();

    useEffect(() => {
        apiFetch("/api/v1/client/product-types")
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
            const res = await apiFetch(`/api/v1/client/orders?${params}`);
            if (!res.ok) {
                const txt = await res.text().catch(() => "");
                console.error("[orders] HTTP " + res.status + ":", txt);
                setOrders([]);
                return;
            }
            const json = await res.json() as { data?: Order[]; pagination?: Pagination };
            setOrders(json.data ?? []);
            if (json.pagination) setPagination(json.pagination);
        } catch (e) { console.error("[orders] fetch error:", e); setOrders([]); }
        finally { setLoading(false); }
    }, [filters]);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);


    return (
        <TemplateColorScope slot="orders">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">주문내역</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">내 주문 현황을 확인합니다</p>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                    ))}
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
                        placeholder="상품/키워드 검색..."
                        onKeyDown={(e) => e.key === "Enter" && setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* Variant 렌더 */}
            {(() => {
                const viewProps = { orders, pagination, loading, onPage: fetchOrders };
                if (templates.orders === "timeline") return <OrdersTimeline {...viewProps} />;
                if (templates.orders === "compact") return <OrdersCompact {...viewProps} />;
                if (templates.orders === "kanban") return <OrdersKanban {...viewProps} />;
                if (templates.orders === "card-grid") return <OrdersCardGrid {...viewProps} />;
                if (templates.orders === "stripe") return <OrdersStripe {...viewProps} />;
                return <OrdersDefault {...viewProps} />;
            })()}
        </div>
        </TemplateColorScope>
    );
}
