"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { OrderDetailModal, useOrderDetailModal } from "@/components/common/OrderDetailModal";
import { ChargeDetailModal, useChargeDetailModal } from "@/components/common/ChargeDetailModal";

const TYPE_LABELS: Record<string, { label: string; className: string }> = {
    CHARGE: { label: "충전", className: "text-success" },
    ORDER_DEBIT: { label: "주문 차감", className: "text-error" },
    REFUND: { label: "환불", className: "text-primary" },
    ADJUSTMENT: { label: "수동 조정", className: "text-warning" },
};

type LedgerEntry = {
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    referenceType: string | null;
    referenceId: string | null;
    description: string | null;
    createdBy: string | null;
    createdAt: string;
    productTitle: string | null;
    orderUnitPrice: number | null;
    orderQuantity: number | null;
    keyword: string | null;
};

type Balance = {
    clientId: string;
    clientType: string;
    available: number;
    totalCharged: number;
    totalUsed: number;
    totalRefunded: number;
};

type ClientInfo = {
    id: number;
    email: string;
    name: string;
    role: string;
    status: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export default function LedgerPage() {
    return (
        <Suspense fallback={<div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>}>
            <LedgerContent />
        </Suspense>
    );
}

function LedgerContent() {
    const { clientId } = useParams<{ clientId: string }>();
    const searchParams = useSearchParams();
    const clientType = searchParams.get("clientType") ?? "client";
    const { orderId: detailOrderId, openOrderDetail, closeOrderDetail } = useOrderDetailModal();
    const { chargeId: detailChargeId, openChargeDetail, closeChargeDetail } = useChargeDetailModal();

    const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
    const [balance, setBalance] = useState<Balance | null>(null);
    const [entries, setEntries] = useState<LedgerEntry[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState("");

    const fetchClientInfo = async () => {
        try {
            const res = await apiFetch(`/api/v1/hq/members/${clientId}`);
            const json = await res.json() as { data?: ClientInfo };
            if (json.data) setClientInfo(json.data);
        } catch { /* ignore */ }
    };

    const fetchBalance = async () => {
        try {
            const res = await apiFetch(`/api/v1/hq/client-balances/${clientId}?clientType=${clientType}`);
            const json = await res.json() as { data?: Balance };
            if (json.data) setBalance(json.data);
        } catch { /* ignore */ }
    };

    const fetchLedger = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20", clientType });
            if (typeFilter) params.set("type", typeFilter);

            const res = await apiFetch(`/api/v1/hq/credit-ledger/${clientId}?${params}`);
            const json = await res.json() as { data?: LedgerEntry[]; pagination?: Pagination };
            if (json.data) {
                setEntries(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("원장 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [clientId, clientType, typeFilter]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { fetchClientInfo(); fetchBalance(); }, [clientId, clientType]);
    useEffect(() => { fetchLedger(); }, [fetchLedger]);

    const formatAmount = (n: number) => {
        const prefix = n > 0 ? "+" : "";
        return prefix + n.toLocaleString("ko-KR") + "원";
    };
    const formatBalance = (n: number) => n.toLocaleString("ko-KR") + "원";
    const formatDateTime = (d: string) => new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5">
                <Link href="/wallet" className="text-[14px] text-primary hover:underline">&larr; 포인트/지갑</Link>
                <div className="mt-2 flex items-center gap-3">
                    <h1 className="text-2xl text-heading">
                        {clientInfo?.name ?? `ID: ${clientId}`}
                    </h1>
                    <span className="rounded-md bg-background-secondary px-2 py-1 text-[14px] font-medium text-foreground">
                        {clientType === "distributor" ? "총판" : "클라이언트"}
                    </span>
                </div>
                {clientInfo && (
                    <div className="mt-2 flex items-center gap-4 text-[14px] text-foreground-secondary">
                        <span>ID: {clientInfo.id}</span>
                        <span>{clientInfo.email}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[13px] font-medium ${clientInfo.status === "active" ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                            {clientInfo.status === "active" ? "활성" : clientInfo.status}
                        </span>
                    </div>
                )}
            </div>

            {/* 잔액 요약 카드 */}
            {balance && (
                <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-xl border border-border bg-background p-5">
                        <p className="text-[14px] text-muted">사용 가능</p>
                        <p className="mt-1 text-xl tabular-nums font-medium text-heading">{formatBalance(balance.available)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-5">
                        <p className="text-[14px] text-muted">총 충전</p>
                        <p className="mt-1 text-xl tabular-nums font-medium text-success">{formatBalance(balance.totalCharged)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-5">
                        <p className="text-[14px] text-muted">총 사용</p>
                        <p className="mt-1 text-xl tabular-nums font-medium text-foreground">{formatBalance(balance.totalUsed)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-5">
                        <p className="text-[14px] text-muted">총 환불</p>
                        <p className="mt-1 text-xl tabular-nums font-medium text-muted">{formatBalance(balance.totalRefunded)}</p>
                    </div>
                </div>
            )}

            {/* 필터 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 유형</option>
                    <option value="CHARGE">충전</option>
                    <option value="ORDER_DEBIT">주문 차감</option>
                    <option value="REFUND">환불</option>
                    <option value="ADJUSTMENT">수동 조정</option>
                </select>
            </div>

            {/* 원장 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">일시</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">유형</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">잔액</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">참조</th>
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">설명</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : entries.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">거래 내역이 없습니다</td></tr>
                            ) : (
                                entries.map((e) => {
                                    const t = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                                    return (
                                        <tr key={e.id} className="transition-colors hover:bg-background-secondary">
                                            <td className="px-5 py-3 tabular-nums text-foreground">{formatDateTime(e.createdAt)}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`text-[14px] font-medium ${t.className}`}>{t.label}</span>
                                            </td>
                                            <td className={`px-4 py-3 text-right tabular-nums font-medium ${e.amount > 0 ? "text-success" : "text-error"}`}>
                                                {formatAmount(e.amount)}
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatBalance(e.balanceAfter)}</td>
                                            <td className="px-4 py-3 text-foreground-secondary">
                                                {e.referenceType === "order" && e.referenceId ? (
                                                    <div>
                                                        <button onClick={() => openOrderDetail(e.referenceId!)} className="text-left text-[14px] text-primary hover:underline">
                                                            {e.productTitle ?? `주문 #${e.referenceId}`}
                                                        </button>
                                                        {e.orderUnitPrice != null && e.orderQuantity != null && (
                                                            <p className="text-[12px] tabular-nums text-muted">{e.orderUnitPrice.toLocaleString()}원 × {e.orderQuantity.toLocaleString()}</p>
                                                        )}
                                                        {e.keyword && (
                                                            <p className="text-[12px] text-muted">키워드: <span className="text-foreground">{e.keyword}</span></p>
                                                        )}
                                                    </div>
                                                ) : e.referenceType === "charge_request" && e.referenceId ? (
                                                    <button onClick={() => openChargeDetail(e.referenceId!)} className="font-mono text-[14px] text-primary hover:underline">
                                                        충전 {e.referenceId.slice(-8)}
                                                    </button>
                                                ) : "-"}
                                            </td>
                                            <td className="px-5 py-3 text-foreground-secondary">{e.description ?? "-"}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}건</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchLedger(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const startPage = Math.max(1, pagination.page - 2);
                                const pageNum = startPage + i;
                                if (pageNum > pagination.total_pages) return null;
                                return (
                                    <button key={pageNum} onClick={() => fetchLedger(pageNum)}
                                        className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${pageNum === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchLedger(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>
            <OrderDetailModal orderId={detailOrderId} onClose={closeOrderDetail} />
            <ChargeDetailModal chargeId={detailChargeId} onClose={closeChargeDetail} onUpdated={() => fetchLedger(pagination.page)} readOnly />
        </div>
    );
}
