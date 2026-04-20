"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { ClientInfoModal, useClientInfoModal } from "@/components/common/ClientInfoModal";
import { OrderDetailModal, useOrderDetailModal } from "@/components/common/OrderDetailModal";
import { AllocationsModal, useAllocationsModal } from "@/components/common/AllocationsModal";

type Order = {
    id: number;
    distributorId: number;
    clientId: string;
    productId: number;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    status: string;
    track: string;
    canceledAt: string | null;
    cancelReason: string | null;
    completedAt: string | null;
    createdAt: string;
    productType: string | null;
    productTitle: string | null;
    clientName: string | null;
    distributorName: string | null;
    startDate: string | null;
    endDate: string | null;
    dailyQty: string | null;
    keyword: string | null;
    participatedQuantity: number;
};

type Pagination = {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
};


const STATUS_LABELS: Record<string, string> = {
    pending: "대기",
    reserved: "예약",
    running: "진행",
    completed: "종료",
    canceled: "취소",
    refunded: "환불",
};

const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning",
    reserved: "bg-primary/10 text-primary",
    running: "bg-info/10 text-info",
    completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted",
    refunded: "bg-error/10 text-error",
};

export default function OrdersPage() {
    return (
        <Suspense fallback={
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        }>
            <OrdersContent />
        </Suspense>
    );
}

function OrdersContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const urlClientId = searchParams.get("clientId") ?? "";
    const urlDistributorId = searchParams.get("distributorId") ?? "";
    const urlPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const urlPerPage = (() => {
        const v = Number(searchParams.get("perPage") ?? "20");
        return [20, 50, 100, 200, 300, 500].includes(v) ? v : 20;
    })();

    const goToPage = useCallback((p: number) => {
        const params = new URLSearchParams(searchParams.toString());
        if (p <= 1) params.delete("page");
        else params.set("page", String(p));
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
    }, [searchParams, router, pathname]);

    const setPerPage = useCallback((v: number) => {
        const params = new URLSearchParams(searchParams.toString());
        if (v === 20) params.delete("perPage");
        else params.set("perPage", String(v));
        params.delete("page"); // 페이지 크기 변경 시 1페이지로 리셋
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
    }, [searchParams, router, pathname]);

    const [orders, setOrders] = useState<Order[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [bulkApproving, setBulkApproving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", distributorId: urlDistributorId, clientId: urlClientId, productType: "", subTypeCode: "", dateFrom: "", dateTo: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [pTypes, setPTypes] = useState<{ code: string; name: string }[]>([]);
    const [subTypes, setSubTypes] = useState<{ code: string; name: string; productType: string }[]>([]);

    useEffect(() => {
        apiFetch("/api/v1/hq/product-types")
            .then((r) => r.json() as Promise<{ data?: { code: string; name: string }[] }>)
            .then((json) => { if (json.data) setPTypes(json.data); })
            .catch(() => {});
    }, []);

    useEffect(() => {
        const qs = filters.productType ? `?productType=${filters.productType}` : "";
        apiFetch(`/api/v1/hq/sub-types${qs}`)
            .then((r) => r.json() as Promise<{ data?: { code: string; name: string; productType: string }[] }>)
            .then((json) => { if (json.data) setSubTypes(json.data); })
            .catch(() => {});
    }, [filters.productType]);
    const { modal, openModal, closeModal } = useClientInfoModal();
    const { orderId: detailOrderId, openOrderDetail, closeOrderDetail } = useOrderDetailModal();
    const { orderId: allocOrderId, openAllocations, closeAllocations } = useAllocationsModal();

    // URL 파라미터 변경 시 필터 동기화
    useEffect(() => {
        setFilters((prev) => ({ ...prev, clientId: urlClientId, distributorId: urlDistributorId }));
    }, [urlClientId, urlDistributorId]);

    const fetchOrders = useCallback(async (page = 1) => {
        setLoading(true);
        setSelectedIds(new Set());
        try {
            const params = new URLSearchParams({ page: String(page), perPage: String(urlPerPage) });
            if (filters.status) params.set("status", filters.status);
            if (filters.distributorId) params.set("distributorId", filters.distributorId);
            if (filters.clientId) params.set("clientId", filters.clientId);
            if (filters.productType) params.set("productType", filters.productType);
            if (filters.subTypeCode) params.set("subTypeCode", filters.subTypeCode);
            if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
            if (filters.dateTo) params.set("dateTo", filters.dateTo);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/orders?${params}`);
            const json = await res.json() as { data?: Order[]; pagination?: Pagination };
            if (json.data) {
                setOrders(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("주문 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters, urlPerPage]);

    useEffect(() => { fetchOrders(urlPage); }, [fetchOrders, urlPage]);

    const handleStatusChange = async (id: number, status: "reserved" | "running" | "completed") => {
        const labels: Record<string, string> = { reserved: "승인(예약)", running: "승인(진행)", completed: "종료" };
        const label = labels[status] ?? status;
        if (!confirm(`이 주문을 '${label}' 상태로 변경하시겠습니까?`)) return;

        try {
            const res = await apiFetch(`/api/v1/hq/orders/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
            });
            if (res.ok) {
                fetchOrders(pagination.page);
            } else {
                const json = await res.json() as { error?: { message?: string } };
                alert(json.error?.message ?? "상태 변경에 실패했습니다");
            }
        } catch {
            alert("상태 변경 중 오류가 발생했습니다");
        }
    };

    // ─── 선택 & 일괄 승인 ───
    const pendingOrdersOnPage = orders.filter((o) => o.status === "pending");
    const allPendingSelected = pendingOrdersOnPage.length > 0
        && pendingOrdersOnPage.every((o) => selectedIds.has(o.id));
    const selectedPendingIds = pendingOrdersOnPage.filter((o) => selectedIds.has(o.id)).map((o) => o.id);

    const toggleRow = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const toggleSelectAllPending = () => {
        if (allPendingSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(pendingOrdersOnPage.map((o) => o.id)));
        }
    };

    const handleBulkApprove = async () => {
        const ids = selectedPendingIds.length > 0 ? selectedPendingIds : pendingOrdersOnPage.map((o) => o.id);
        if (ids.length === 0) { alert("승인할 대기 주문이 없습니다"); return; }
        if (!confirm(`${ids.length}건의 대기 주문을 일괄 승인하시겠습니까?`)) return;

        setBulkApproving(true);
        try {
            const res = await apiFetch("/api/v1/hq/orders/bulk-approve", {
                method: "POST",
                body: JSON.stringify({ orderIds: ids }),
            });
            const json = await res.json() as { data?: { ok: number[]; failed: { id: number; reason: string }[] }; error?: { message?: string } };
            if (!res.ok) { alert(json.error?.message ?? "일괄 승인 실패"); return; }
            const okCount = json.data?.ok.length ?? 0;
            const failCount = json.data?.failed.length ?? 0;
            alert(`승인 ${okCount}건${failCount > 0 ? ` · 실패 ${failCount}건` : ""}`);
            fetchOrders(pagination.page);
        } catch {
            alert("일괄 승인 중 오류");
        } finally {
            setBulkApproving(false);
        }
    };

    const formatDateParts = (iso: string) => {
        const d = new Date(iso);
        const yy = String(d.getFullYear()).slice(-2);
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        const hh = String(d.getHours()).padStart(2, "0");
        const mi = String(d.getMinutes()).padStart(2, "0");
        return { date: `${yy}.${mm}.${dd}`, time: `${hh}:${mi}` };
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">주문 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">주문 현황을 조회하고 관리합니다</p>
                </div>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="pending">대기</option>
                    <option value="reserved">예약</option>
                    <option value="running">진행</option>
                    <option value="completed">종료</option>
                    <option value="canceled">취소</option>
                    <option value="refunded">환불</option>
                </select>
                <select value={filters.productType} onChange={(e) => setFilters((prev) => ({ ...prev, productType: e.target.value, subTypeCode: "" }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">상품 유형</option>
                    {pTypes.map((pt) => <option key={pt.code} value={pt.code}>{pt.name}</option>)}
                </select>
                <select value={filters.subTypeCode} onChange={(e) => setFilters((prev) => ({ ...prev, subTypeCode: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">세부 유형</option>
                    {subTypes.map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
                </select>
                <div className="flex items-center gap-1.5">
                    <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                        onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                        className="cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <span className="text-[14px] text-muted">~</span>
                    <input type="date" value={filters.dateTo} onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                        onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                        className="cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="총판/클라이언트/키워드 검색..."
                        onKeyDown={(e) => e.key === "Enter" && setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setFilters((prev) => ({ ...prev, search: searchInput }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* 툴바: 페이지 크기 + 일괄 승인 */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] text-foreground-secondary">
                    <span>페이지당</span>
                    <select value={urlPerPage} onChange={(e) => setPerPage(Number(e.target.value))}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-[14px] outline-none focus:border-primary">
                        {[20, 50, 100, 200, 300, 500].map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <span>행</span>
                    {selectedIds.size > 0 && (
                        <span className="ml-2 rounded bg-primary/10 px-2 py-0.5 text-[12px] font-medium text-primary">
                            {selectedIds.size}건 선택
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={handleBulkApprove} disabled={bulkApproving || pendingOrdersOnPage.length === 0}
                        className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-40">
                        {bulkApproving
                            ? "승인 중..."
                            : selectedPendingIds.length > 0
                                ? `선택 승인 (${selectedPendingIds.length})`
                                : `페이지 전체 승인 (${pendingOrdersOnPage.length})`}
                    </button>
                </div>
            </div>

            {/* 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1590px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="w-10 px-3 py-3 text-center font-medium text-foreground-secondary">
                                    <input type="checkbox" checked={allPendingSelected}
                                        disabled={pendingOrdersOnPage.length === 0}
                                        onChange={toggleSelectAllPending}
                                        className="h-4 w-4 accent-primary disabled:opacity-30"
                                        title={pendingOrdersOnPage.length === 0 ? "대기 주문 없음" : "페이지 내 대기 주문 전체 선택"} />
                                </th>
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">총판/클라이언트</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">키워드</th>
                                <th className="w-[7.5rem] px-3 py-3 text-right font-medium text-foreground-secondary">기간</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">수량</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">참여</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">주문일</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={12} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : orders.length === 0 ? (
                                <tr><td colSpan={12} className="px-5 py-12 text-center text-muted">주문이 없습니다</td></tr>
                            ) : (
                                orders.map((order) => (
                                    <tr key={order.id} className={`transition-colors hover:bg-background-secondary ${selectedIds.has(order.id) ? "bg-primary/5" : ""}`}>
                                        <td className="px-3 py-3 text-center">
                                            <input type="checkbox"
                                                checked={selectedIds.has(order.id)}
                                                disabled={order.status !== "pending"}
                                                onChange={() => toggleRow(order.id)}
                                                className="h-4 w-4 accent-primary disabled:opacity-20"
                                                title={order.status === "pending" ? "" : "대기 주문만 선택 가능"} />
                                        </td>
                                        <td className="px-5 py-3 tabular-nums text-muted">{order.id}</td>
                                        <td className="px-4 py-3">
                                            <button
                                                onClick={() => openModal("distributor", order.distributorId, order.distributorName ?? `총판 #${order.distributorId}`)}
                                                className="text-left text-primary underline decoration-primary/30 hover:decoration-primary">
                                                {order.distributorName ?? `#${order.distributorId}`}
                                            </button>
                                            <div>
                                                <button
                                                    onClick={() => openModal("client", order.clientId, order.clientName ?? `클라이언트 #${order.clientId}`)}
                                                    className="text-left text-[12px] text-muted underline decoration-muted/30 hover:text-primary hover:decoration-primary">
                                                    {order.clientName ?? order.clientId}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <a href={`/products/${order.productId}/edit`} target="_blank" rel="noreferrer"
                                                className="font-medium text-primary underline decoration-primary/30 hover:decoration-primary">
                                                {order.productTitle ?? `#${order.productId}`}
                                            </a>
                                            {order.productType && (
                                                <div className="text-[12px] text-muted">{order.productType}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-foreground">{order.keyword ?? "-"}</td>
                                        <td className="px-3 py-3 text-right tabular-nums text-foreground">
                                            {order.startDate && order.endDate ? (() => {
                                                const s = new Date(order.startDate);
                                                const e = new Date(order.endDate);
                                                const yy = String(s.getFullYear()).slice(2);
                                                const sm = String(s.getMonth() + 1).padStart(2, "0");
                                                const sd = String(s.getDate()).padStart(2, "0");
                                                const ed = String(e.getDate()).padStart(2, "0");
                                                const diff = Math.ceil((e.getTime() - s.getTime()) / 86400000) + 1;
                                                return (
                                                    <div>
                                                        <div>{`${yy}.${sm}.${sd}~${ed}`}</div>
                                                        <div className="text-[12px] text-muted">{diff}일</div>
                                                    </div>
                                                );
                                            })() : <span className="text-muted">-</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            <div className="font-medium text-foreground">{order.quantity.toLocaleString()}</div>
                                            {order.dailyQty && (
                                                <div className="text-[12px] text-muted">
                                                    일 {Number(order.dailyQty).toLocaleString()}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {(() => {
                                                const done = order.participatedQuantity ?? 0;
                                                const pct = order.quantity > 0 ? Math.round((done / order.quantity) * 100) : 0;
                                                return (
                                                    <div>
                                                        <div className="font-medium text-foreground">
                                                            {done.toLocaleString()}
                                                            <span className="ml-1 text-[12px] text-muted">({pct}%)</span>
                                                        </div>
                                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-background-secondary">
                                                            <div className="h-full bg-primary transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums">
                                            <div className="font-medium text-heading">{order.totalPrice.toLocaleString()}원</div>
                                            <div className="text-[12px] text-muted">{order.unitPrice.toLocaleString()}원 × {order.quantity.toLocaleString()}</div>
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground-secondary">
                                            {(() => {
                                                const p = formatDateParts(order.createdAt);
                                                return (
                                                    <div>
                                                        <div>{p.date}</div>
                                                        <div className="text-[12px] text-muted">{p.time}</div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[order.status] ?? ""}`}>
                                                {STATUS_LABELS[order.status] ?? order.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="grid grid-flow-col grid-rows-2 gap-x-2 gap-y-1">
                                                <button onClick={() => openOrderDetail(order.id)} className="rounded px-2 py-1 text-[13px] text-primary hover:bg-primary/5">상세</button>
                                                <button onClick={() => openAllocations(order.id)} className="rounded px-2 py-1 text-[13px] text-primary hover:bg-primary/5">세부</button>
                                                {order.status === "pending" && (() => {
                                                    const isFuture = order.startDate && new Date(order.startDate) > new Date();
                                                    return (
                                                        <button onClick={() => handleStatusChange(order.id, isFuture ? "reserved" : "running")}
                                                            className="rounded px-2 py-1 text-[13px] text-info hover:bg-info/5">승인</button>
                                                    );
                                                })()}
                                                {order.status === "reserved" && (
                                                    <button onClick={() => handleStatusChange(order.id, "running")}
                                                        className="rounded px-2 py-1 text-[13px] text-info hover:bg-info/5">진행</button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">
                            전체 {pagination.total}개 중 {(pagination.page - 1) * pagination.per_page + 1}-{Math.min(pagination.page * pagination.per_page, pagination.total)}개
                        </p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => goToPage(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const startPage = Math.max(1, pagination.page - 2);
                                const pageNum = startPage + i;
                                if (pageNum > pagination.total_pages) return null;
                                return (
                                    <button key={pageNum} onClick={() => goToPage(pageNum)}
                                        className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${pageNum === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => goToPage(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            {modal && <ClientInfoModal data={modal} onClose={closeModal} />}
            <OrderDetailModal
                orderId={detailOrderId}
                onClose={closeOrderDetail}
                onUpdated={() => fetchOrders(pagination.page)}
                onOpenAllocations={openAllocations}
            />
            {allocOrderId && (
                <AllocationsModal
                    orderId={allocOrderId}
                    onClose={closeAllocations}
                    onChanged={() => fetchOrders(pagination.page)}
                />
            )}
        </div>
    );
}
