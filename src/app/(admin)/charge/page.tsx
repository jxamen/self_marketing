"use client";

import { Suspense, useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { ClientInfoModal, useClientInfoModal } from "@/components/common/ClientInfoModal";
import { ChargeDetailModal, useChargeDetailModal } from "@/components/common/ChargeDetailModal";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    pending: { label: "대기", className: "bg-warning/10 text-warning" },
    processing: { label: "처리중", className: "bg-primary/10 text-primary" },
    approved: { label: "승인", className: "bg-success/10 text-success" },
    canceled: { label: "취소", className: "bg-error/10 text-error" },
    refunded: { label: "환불", className: "bg-muted/10 text-muted" },
};

const CLIENT_TYPE_LABELS: Record<string, string> = {
    distributor: "총판",
    client: "클라이언트",
};

type Charge = {
    id: string;
    clientId: string;
    clientType: string;
    clientName: string | null;
    supplyAmount: number;
    vatAmount: number;
    totalAmount: number;
    status: string;
    paymentConfirmed: number;
    invoiceIssued: number;
    approved: number;
    memo: string | null;
    createdBy: string;
    createdAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };
type Tab = "all" | "pending" | "escalated";

export default function ChargePage() {
    return (
        <Suspense fallback={<div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>}>
            <ChargeContent />
        </Suspense>
    );
}

function ChargeContent() {
    const searchParams = useSearchParams();
    const urlClientId = searchParams.get("clientId") ?? "";
    const urlClientType = searchParams.get("clientType") ?? "";

    const [charges, setCharges] = useState<Charge[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<Tab>("all");
    const [filters, setFilters] = useState({ status: "", clientId: urlClientId, search: "", dateFrom: "", dateTo: "" });
    const [searchInput, setSearchInput] = useState("");
    const [actionLoading, setActionLoading] = useState("");
    const { modal, openModal, closeModal } = useClientInfoModal();
    const { chargeId: detailChargeId, openChargeDetail, closeChargeDetail } = useChargeDetailModal();

    // URL 파라미터 변경 시 필터 동기화
    useEffect(() => {
        setFilters((prev) => ({ ...prev, clientId: urlClientId }));
    }, [urlClientId]);

    const fetchCharges = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            let url: string;
            const params = new URLSearchParams({ page: String(page), perPage: "20" });

            if (tab === "pending") {
                url = `/api/v1/hq/charges/pending?${params}`;
            } else if (tab === "escalated") {
                url = `/api/v1/hq/charges/escalated?${params}`;
            } else {
                if (filters.status === "unpaid") {
                    params.set("unpaid", "1");
                } else if (filters.status === "no_invoice") {
                    params.set("noInvoice", "1");
                } else if (filters.status) {
                    params.set("status", filters.status);
                }
                if (filters.clientId) params.set("clientId", filters.clientId);
                if (urlClientType) params.set("clientType", urlClientType);
                if (filters.search) params.set("search", filters.search);
                if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
                if (filters.dateTo) params.set("dateTo", filters.dateTo);
                url = `/api/v1/hq/charges?${params}`;
            }

            const res = await apiFetch(url);
            const json = await res.json() as { data?: Charge[]; pagination?: Pagination };
            if (json.data) {
                setCharges(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("충전 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [tab, filters, urlClientType]);

    useEffect(() => { fetchCharges(); }, [fetchCharges]);

    const handleSearch = () => setFilters((prev) => ({ ...prev, search: searchInput }));

    // ─── 액션 핸들러 ───

    const handleAction = async (chargeId: string, action: string, body: Record<string, unknown> = {}, method = "PUT") => {
        const key = `${chargeId}-${action}`;
        setActionLoading(key);
        try {
            const res = await apiFetch(`/api/v1/hq/charges/${chargeId}/${action}`, { method, body: method !== "DELETE" ? JSON.stringify(body) : undefined });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "처리에 실패했습니다");
                return;
            }
            await fetchCharges(pagination.page);
        } catch { alert("네트워크 오류"); }
        finally { setActionLoading(""); }
    };

    const handleDelete = async (chargeId: string) => {
        if (!confirm("이 충전 요청을 삭제하시겠습니까?")) return;
        setActionLoading(`${chargeId}-delete`);
        try {
            const res = await apiFetch(`/api/v1/hq/charges/${chargeId}`, { method: "DELETE" });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "삭제에 실패했습니다");
                return;
            }
            await fetchCharges(pagination.page);
        } catch { alert("네트워크 오류"); }
        finally { setActionLoading(""); }
    };

    // ─── 합계 계산 ───

    const summary = useMemo(() => {
        const supply = charges.reduce((s, c) => s + c.supplyAmount, 0);
        const vat = charges.reduce((s, c) => s + c.vatAmount, 0);
        const confirmedSupply = charges.filter((c) => c.paymentConfirmed).reduce((s, c) => s + c.supplyAmount, 0);
        const confirmedVat = charges.filter((c) => c.paymentConfirmed).reduce((s, c) => s + c.vatAmount, 0);
        const unconfirmedSupply = supply - confirmedSupply;
        const unconfirmedVat = vat - confirmedVat;
        return { supply, vat, confirmedSupply, confirmedVat, unconfirmedSupply, unconfirmedVat };
    }, [charges]);

    // ─── 신청자 목록 (필터용) ───

    const clientOptions = useMemo(() => {
        const map = new Map<string, string>();
        for (const c of charges) {
            map.set(c.clientId, c.clientName ?? c.clientId);
        }
        return Array.from(map.entries());
    }, [charges]);

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";
    const formatDate = (d: string) => new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

    const tabs: { key: Tab; label: string }[] = [
        { key: "all", label: "전체" },
        { key: "pending", label: "미처리" },
        { key: "escalated", label: "장기 미처리" },
    ];

    // ─── 3-Check 버튼 컴포넌트 ───

    const CheckCell = ({ chargeId, checked, action, resetAction, label, body, canProcess }: {
        chargeId: string; checked: boolean; action: string; resetAction: string; label: string; body: Record<string, unknown>; canProcess: boolean;
    }) => {
        const key = `${chargeId}-${action}`;
        const resetKey = `${chargeId}-${resetAction}`;

        if (!canProcess) {
            return <span className={`inline-block h-3 w-3 rounded-full ${checked ? "bg-success" : "bg-border"}`} />;
        }

        if (checked) {
            return (
                <button onClick={() => handleAction(chargeId, resetAction)}
                    disabled={!!actionLoading} title={`${label} 취소 (클릭)`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-success/15 transition-colors hover:bg-error/15 disabled:opacity-40 group/check">
                    {actionLoading === resetKey
                        ? <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-error border-t-transparent" />
                        : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-success group-hover/check:hidden"><path d="M20 6L9 17l-5-5" /></svg>}
                    {actionLoading !== resetKey && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="hidden text-error group-hover/check:block"><path d="M18 6L6 18M6 6l12 12" /></svg>}
                </button>
            );
        }

        return (
            <button onClick={() => handleAction(chargeId, action, body)}
                disabled={!!actionLoading}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-border text-muted transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary disabled:opacity-40"
                title={label}>
                {actionLoading === key ? <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" /> :
                    <span className="text-[10px] font-bold">{label[0]}</span>}
            </button>
        );
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">충전 관리</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">충전 요청을 확인하고 처리합니다</p>
                {urlClientId && (
                    <div className="mt-2 flex items-center gap-2">
                        <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-[14px] font-medium text-primary">
                            {urlClientType === "distributor" ? "총판" : "클라이언트"} ID: {urlClientId}
                        </span>
                        <a href="/charge" className="text-[14px] text-muted hover:text-foreground">전체 보기</a>
                    </div>
                )}
            </div>

            {/* 합계 카드 */}
            {!loading && charges.length > 0 && (
                <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">충전 신청액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-heading">{formatAmount(summary.supply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmount(summary.vat)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">입금 확인액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-success">{formatAmount(summary.confirmedSupply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmount(summary.confirmedVat)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">미입금액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-warning">{formatAmount(summary.unconfirmedSupply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmount(summary.unconfirmedVat)}</p>
                    </div>
                </div>
            )}

            {/* 탭 */}
            <div className="mb-4 flex items-center gap-1 border-b border-border">
                {tabs.map((t) => (
                    <button key={t.key} onClick={() => setTab(t.key)}
                        className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === t.key ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* 필터 */}
            {tab === "all" && (
                <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                    <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                        <option value="">전체 상태</option>
                        <option value="pending">대기</option>
                        <option value="processing">처리중</option>
                        <option value="approved">승인</option>
                        <option value="canceled">취소</option>
                        <option value="refunded">환불</option>
                        <option value="unpaid">미입금</option>
                        <option value="no_invoice">계산서 미발행</option>
                    </select>
                    {clientOptions.length > 1 && (
                        <select value={filters.clientId} onChange={(e) => setFilters((prev) => ({ ...prev, clientId: e.target.value }))}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">전체 신청자</option>
                            {clientOptions.map(([id, name]) => (
                                <option key={id} value={id}>{name}</option>
                            ))}
                        </select>
                    )}
                    <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <span className="text-muted">~</span>
                    <input type="date" value={filters.dateTo} onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <div className="ml-auto flex items-center gap-2">
                        <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="이름 또는 ID 검색..."
                            className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                        <button onClick={handleSearch}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                    </div>
                </div>
            )}

            {/* 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">클라이언트</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">충전액</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">승인</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">입금</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">계산서</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">요청일</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={9} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : charges.length === 0 ? (
                                <tr><td colSpan={9} className="px-5 py-12 text-center text-muted">충전 요청이 없습니다</td></tr>
                            ) : charges.map((c, idx) => {
                                const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                                const canProcess = c.status !== "canceled" && c.status !== "refunded";
                                return (
                                    <tr key={c.id} className="group/row transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                        <td className="px-4 py-3">
                                            <button onClick={() => openModal(c.clientType as "client" | "distributor", c.clientId, c.clientName ?? c.clientId)}
                                                className="text-left font-medium text-heading underline decoration-transparent hover:decoration-primary hover:text-primary">
                                                {c.clientName ?? c.clientId}
                                            </button>
                                            <div className="text-[12px] text-muted">{CLIENT_TYPE_LABELS[c.clientType] ?? c.clientType}</div>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <p className="tabular-nums font-medium text-heading">{formatAmount(c.supplyAmount)}</p>
                                            <p className="text-[12px] tabular-nums text-muted">VAT {formatAmount(c.vatAmount)}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <CheckCell chargeId={c.id} checked={!!c.approved} action="approve" resetAction="reset-approval" label="승인" body={{ approved: true }} canProcess={canProcess} />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <CheckCell chargeId={c.id} checked={!!c.paymentConfirmed} action="payment-confirm" resetAction="reset-payment" label="입금" body={{ confirmed: true }} canProcess={canProcess} />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <CheckCell chargeId={c.id} checked={!!c.invoiceIssued} action="invoice-issue" resetAction="reset-invoice" label="계산서" body={{ invoiceId: `INV-${Date.now()}` }} canProcess={canProcess} />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${st.className}`}>{st.label}</span>
                                        </td>
                                        <td className="px-4 py-3 text-center tabular-nums text-foreground">{formatDate(c.createdAt)}</td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <button onClick={() => openChargeDetail(c.id)} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상세</button>
                                                {!c.approved && (
                                                    <button onClick={() => handleDelete(c.id)}
                                                        disabled={!!actionLoading}
                                                        className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5 disabled:opacity-40">삭제</button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}건</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchCharges(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const s = Math.max(1, pagination.page - 2);
                                const n = s + i;
                                if (n > pagination.total_pages) return null;
                                return <button key={n} onClick={() => fetchCharges(n)} className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${n === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>{n}</button>;
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchCharges(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            {modal && <ClientInfoModal data={modal} onClose={closeModal} />}
            <ChargeDetailModal chargeId={detailChargeId} onClose={closeChargeDetail} onUpdated={() => fetchCharges(pagination.page)} />
        </div>
    );
}
