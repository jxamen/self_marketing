"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { OrderDetailModal, useOrderDetailModal } from "@/components/common/OrderDetailModal";
import { AllocationsModal, useAllocationsModal } from "@/components/common/AllocationsModal";
import { ChargeDetailModal, useChargeDetailModal } from "@/components/common/ChargeDetailModal";

const CLIENT_TYPE_LABELS: Record<string, string> = {
    distributor: "총판",
    client: "클라이언트",
};

const TYPE_LABELS: Record<string, { label: string; className: string }> = {
    CHARGE: { label: "충전", className: "text-success" },
    ORDER_DEBIT: { label: "주문 차감", className: "text-error" },
    REFUND: { label: "환불", className: "text-primary" },
    ADJUSTMENT: { label: "수동 조정", className: "text-warning" },
};

type Balance = {
    clientId: string;
    clientType: string;
    clientName: string | null;
    available: number;
    totalCharged: number;
    totalUsed: number;
    totalRefunded: number;
    updatedAt: string;
};

type LedgerEntry = {
    id: string;
    clientId: string;
    clientType: string;
    clientName: string | null;
    type: string;
    amount: number;
    balanceAfter: number;
    referenceType: string | null;
    referenceId: string | null;
    description: string | null;
    createdAt: string;
    productTitle: string | null;
    orderUnitPrice: number | null;
    orderQuantity: number | null;
    keyword: string | null;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };
type Tab = "balances" | "ledger";

export default function WalletPage() {
    const [tab, setTab] = useState<Tab>("ledger");
    const { orderId: detailOrderId, openOrderDetail, closeOrderDetail } = useOrderDetailModal();
    const { orderId: allocOrderId, openAllocations, closeAllocations } = useAllocationsModal();
    const { chargeId: detailChargeId, openChargeDetail, closeChargeDetail } = useChargeDetailModal();

    // ─── 잔액 탭 state ───
    const [balances, setBalances] = useState<Balance[]>([]);
    const [balPagination, setBalPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [balLoading, setBalLoading] = useState(true);
    const [balFilters, setBalFilters] = useState({ clientType: "", search: "" });
    const [balSearchInput, setBalSearchInput] = useState("");

    // ─── 전체 내역 탭 state ───
    const [ledger, setLedger] = useState<LedgerEntry[]>([]);
    const [ledPagination, setLedPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [ledLoading, setLedLoading] = useState(true);
    const [ledFilters, setLedFilters] = useState({ type: "", clientType: "", search: "", dateFrom: "", dateTo: "" });
    const [ledSearchInput, setLedSearchInput] = useState("");
    const [excelLoading, setExcelLoading] = useState(false);
    const [reverseLoading, setReverseLoading] = useState(false);

    // ─── 수동 조정 모달 ───
    const [adjustOpen, setAdjustOpen] = useState(false);
    const [adjustForm, setAdjustForm] = useState({ clientId: "", clientType: "client", amount: "", description: "" });
    const [adjustLoading, setAdjustLoading] = useState(false);
    const [adjustError, setAdjustError] = useState("");

    // ─── 잔액 fetch ───
    const fetchBalances = useCallback(async (page = 1) => {
        setBalLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (balFilters.clientType) params.set("clientType", balFilters.clientType);
            if (balFilters.search) params.set("search", balFilters.search);
            const res = await apiFetch(`/api/v1/hq/client-balances?${params}`);
            const json = await res.json() as { data?: Balance[]; pagination?: Pagination };
            if (json.data) { setBalances(json.data); if (json.pagination) setBalPagination(json.pagination); }
        } catch (e) { console.error("잔액 목록 로드 실패:", e); }
        finally { setBalLoading(false); }
    }, [balFilters]);

    // ─── 전체 내역 fetch ───
    const fetchLedger = useCallback(async (page = 1) => {
        setLedLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (ledFilters.type) params.set("type", ledFilters.type);
            if (ledFilters.clientType) params.set("clientType", ledFilters.clientType);
            if (ledFilters.search) params.set("search", ledFilters.search);
            if (ledFilters.dateFrom) params.set("dateFrom", ledFilters.dateFrom);
            if (ledFilters.dateTo) params.set("dateTo", ledFilters.dateTo);
            const res = await apiFetch(`/api/v1/hq/credit-ledger/all?${params}`);
            const json = await res.json() as { data?: LedgerEntry[]; pagination?: Pagination };
            if (json.data) { setLedger(json.data); if (json.pagination) setLedPagination(json.pagination); }
        } catch (e) { console.error("원장 로드 실패:", e); }
        finally { setLedLoading(false); }
    }, [ledFilters]);

    useEffect(() => { if (tab === "balances") fetchBalances(); }, [tab, fetchBalances]);
    useEffect(() => { if (tab === "ledger") fetchLedger(); }, [tab, fetchLedger]);

    const handleExcelDownload = async () => {
        setExcelLoading(true);
        try {
            // 전체 데이터를 가져오기 위해 perPage를 크게 설정
            const params = new URLSearchParams({ page: "1", perPage: "10000" });
            if (ledFilters.type) params.set("type", ledFilters.type);
            if (ledFilters.clientType) params.set("clientType", ledFilters.clientType);
            if (ledFilters.search) params.set("search", ledFilters.search);
            if (ledFilters.dateFrom) params.set("dateFrom", ledFilters.dateFrom);
            if (ledFilters.dateTo) params.set("dateTo", ledFilters.dateTo);

            const res = await apiFetch(`/api/v1/hq/credit-ledger/all?${params}`);
            const json = await res.json() as { data?: LedgerEntry[] };
            if (!json.data || json.data.length === 0) {
                alert("다운로드할 데이터가 없습니다");
                return;
            }

            const TYPE_KR: Record<string, string> = { CHARGE: "충전", ORDER_DEBIT: "주문 차감", REFUND: "환불", ADJUSTMENT: "수동 조정" };
            const header = ["일시", "클라이언트", "유형", "금액", "잔액", "참조", "설명"];
            const rows = json.data.map((e) => [
                formatDateTime(e.createdAt),
                e.clientName ?? e.clientId,
                TYPE_KR[e.type] ?? e.type,
                e.amount.toString(),
                e.balanceAfter.toString(),
                e.referenceType && e.referenceId ? `${e.referenceType}#${e.referenceId}` : "",
                e.description ?? "",
            ]);

            const bom = "\uFEFF";
            const csv = bom + [header, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const dateStr = new Date().toISOString().slice(0, 10);
            a.download = `포인트내역_${dateStr}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (e) {
            console.error("엑셀 다운로드 실패:", e);
            alert("다운로드에 실패했습니다");
        } finally {
            setExcelLoading(false);
        }
    };

    const handleAdjust = async () => {
        setAdjustLoading(true);
        setAdjustError("");
        try {
            const res = await apiFetch("/api/v1/hq/credit-ledger/adjust", {
                method: "POST",
                body: JSON.stringify({
                    clientId: adjustForm.clientId,
                    clientType: adjustForm.clientType,
                    amount: Number(adjustForm.amount),
                    description: adjustForm.description,
                }),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) { setAdjustError(json.error?.message ?? "조정에 실패했습니다"); return; }
            setAdjustOpen(false);
            setAdjustForm({ clientId: "", clientType: "client", amount: "", description: "" });
            fetchBalances(balPagination.page);
            if (tab === "ledger") fetchLedger(ledPagination.page);
        } catch { setAdjustError("네트워크 오류"); }
        finally { setAdjustLoading(false); }
    };

    const handleReverse = async (ids: string[]) => {
        if (ids.length === 0) return;
        const msg = ids.length === 1 ? "이 항목을 역분개하시겠습니까?" : `${ids.length}건을 역분개하시겠습니까?`;
        if (!confirm(msg + "\n(반대 금액의 조정 항목이 생성됩니다)")) return;

        setReverseLoading(true);
        try {
            const res = await apiFetch("/api/v1/hq/credit-ledger/reverse", {
                method: "POST",
                body: JSON.stringify({ entryIds: ids }),
            });
            const json = await res.json() as { data?: { message: string; success?: number; failed?: number }; error?: { message: string } };
            if (!res.ok) {
                alert(json.error?.message ?? "역분개에 실패했습니다");
                return;
            }
            alert(json.data?.message ?? "역분개 처리되었습니다");
            fetchLedger(ledPagination.page);
            fetchBalances(balPagination.page);
        } catch {
            alert("네트워크 오류");
        } finally {
            setReverseLoading(false);
        }
    };

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";
    const formatSignedAmount = (n: number) => (n > 0 ? "+" : "") + n.toLocaleString("ko-KR") + "원";
    const formatDateTime = (d: string) => {
        const dt = new Date(d);
        const yy = String(dt.getFullYear()).slice(2);
        const mm = String(dt.getMonth() + 1).padStart(2, "0");
        const dd = String(dt.getDate()).padStart(2, "0");
        const hh = String(dt.getHours()).padStart(2, "0");
        const mi = String(dt.getMinutes()).padStart(2, "0");
        return `${yy}.${mm}.${dd} ${hh}:${mi}`;
    };

    const Paginator = ({ p, onPage }: { p: Pagination; onPage: (n: number) => void }) => {
        if (p.total_pages <= 1) return null;
        return (
            <div className="flex items-center justify-between border-t border-border px-5 py-3">
                <p className="text-[14px] text-muted">전체 {p.total}건</p>
                <div className="flex items-center gap-1">
                    <button disabled={p.page <= 1} onClick={() => onPage(p.page - 1)} className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                    {Array.from({ length: Math.min(p.total_pages, 5) }, (_, i) => {
                        const s = Math.max(1, p.page - 2);
                        const n = s + i;
                        if (n > p.total_pages) return null;
                        return <button key={n} onClick={() => onPage(n)} className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${n === p.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>{n}</button>;
                    })}
                    <button disabled={p.page >= p.total_pages} onClick={() => onPage(p.page + 1)} className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                </div>
            </div>
        );
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">포인트/지갑</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">클라이언트 잔액과 포인트 내역을 관리합니다</p>
            </div>

            {/* 탭 */}
            <div className="mb-4 flex items-center gap-1 border-b border-border">
                <button onClick={() => setTab("balances")} className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "balances" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>잔액</button>
                <button onClick={() => setTab("ledger")} className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "ledger" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>전체 내역</button>
            </div>

            {/* ═══ 잔액 탭 ═══ */}
            {tab === "balances" && (
                <>
                    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                        <select value={balFilters.clientType} onChange={(e) => setBalFilters((p) => ({ ...p, clientType: e.target.value }))}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">전체 유형</option>
                            <option value="distributor">총판</option>
                            <option value="client">클라이언트</option>
                        </select>
                        <div className="ml-auto flex items-center gap-2">
                            <input type="text" value={balSearchInput} onChange={(e) => setBalSearchInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && setBalFilters((p) => ({ ...p, search: balSearchInput }))} placeholder="이름 또는 ID 검색..."
                                className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            <button onClick={() => setBalFilters((p) => ({ ...p, search: balSearchInput }))}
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
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">사용 가능 잔액</th>
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총 충전</th>
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총 사용</th>
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총 환불</th>
                                        <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border-light">
                                    {balLoading ? (
                                        <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                                    ) : balances.length === 0 ? (
                                        <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">잔액 데이터가 없습니다</td></tr>
                                    ) : balances.map((b, idx) => (
                                        <tr key={`${b.clientId}-${b.clientType}`} className="transition-colors hover:bg-background-secondary">
                                            <td className="px-5 py-3 tabular-nums text-muted">{balPagination.total - ((balPagination.page - 1) * balPagination.per_page + idx)}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-heading">{b.clientName ?? b.clientId}</div>
                                                <div className="text-[12px] text-muted">{CLIENT_TYPE_LABELS[b.clientType] ?? b.clientType}</div>
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{formatAmount(b.available)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums text-success">{formatAmount(b.totalCharged)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(b.totalUsed)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums text-muted">{formatAmount(b.totalRefunded)}</td>
                                            <td className="px-5 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <Link href={`/wallet/${b.clientId}?clientType=${b.clientType}`} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">원장</Link>
                                                    <button onClick={() => { setAdjustForm((p) => ({ ...p, clientId: b.clientId, clientType: b.clientType })); setAdjustOpen(true); }}
                                                        className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">조정</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Paginator p={balPagination} onPage={fetchBalances} />
                    </div>
                </>
            )}

            {/* ═══ 전체 내역 탭 ═══ */}
            {tab === "ledger" && (
                <>
                    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-5 py-4">
                        <select value={ledFilters.type} onChange={(e) => setLedFilters((p) => ({ ...p, type: e.target.value }))}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">전체 유형</option>
                            <option value="CHARGE">충전</option>
                            <option value="ORDER_DEBIT">주문 차감</option>
                            <option value="REFUND">환불</option>
                            <option value="ADJUSTMENT">수동 조정</option>
                        </select>
                        <select value={ledFilters.clientType} onChange={(e) => setLedFilters((p) => ({ ...p, clientType: e.target.value }))}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">전체 대상</option>
                            <option value="distributor">총판</option>
                            <option value="client">클라이언트</option>
                        </select>
                        <div className="flex items-center gap-1.5">
                            <input type="date" value={ledFilters.dateFrom} onChange={(e) => setLedFilters((p) => ({ ...p, dateFrom: e.target.value }))}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            <span className="text-[14px] text-muted">~</span>
                            <input type="date" value={ledFilters.dateTo} onChange={(e) => setLedFilters((p) => ({ ...p, dateTo: e.target.value }))}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div className="ml-auto flex items-center gap-2">
                            <input type="text" value={ledSearchInput} onChange={(e) => setLedSearchInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && setLedFilters((p) => ({ ...p, search: ledSearchInput }))} placeholder="이름 또는 ID 검색..."
                                className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            <button onClick={() => setLedFilters((p) => ({ ...p, search: ledSearchInput }))}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                            <button onClick={handleExcelDownload} disabled={excelLoading}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">
                                {excelLoading ? "다운로드 중..." : "엑셀 다운로드"}
                            </button>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border bg-background">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1152px] text-[14px]">
                                <thead>
                                    <tr className="border-b border-border bg-background-secondary">
                                        <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                        <th className="px-4 py-3 text-left font-medium text-foreground-secondary">클라이언트</th>
                                        <th className="px-4 py-3 text-center font-medium text-foreground-secondary">유형</th>
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                        <th className="px-4 py-3 text-right font-medium text-foreground-secondary">잔액</th>
                                        <th className="px-4 py-3 text-left font-medium text-foreground-secondary">참조</th>
                                        <th className="px-4 py-3 text-left font-medium text-foreground-secondary">설명</th>
                                        <th className="px-5 py-3 text-left font-medium text-foreground-secondary">일시</th>
                                        <th className="w-24 px-3 py-3 text-center font-medium text-foreground-secondary">관리</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border-light">
                                    {ledLoading ? (
                                        <tr><td colSpan={10} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                                    ) : ledger.length === 0 ? (
                                        <tr><td colSpan={10} className="px-5 py-12 text-center text-muted">포인트 내역이 없습니다</td></tr>
                                    ) : ledger.map((e, idx) => {
                                        const t = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                                        return (
                                            <tr key={e.id} className={`transition-colors hover:bg-background-secondary ${e.referenceType === "reversal" ? "opacity-50" : ""}`}>
                                                <td className="px-5 py-3 tabular-nums text-muted">{ledPagination.total - ((ledPagination.page - 1) * ledPagination.per_page + idx)}</td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-heading">{e.clientName ?? e.clientId}</div>
                                                    <div className="text-[12px] text-muted">{CLIENT_TYPE_LABELS[e.clientType] ?? e.clientType}</div>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`text-[14px] font-medium ${t.className}`}>{t.label}</span>
                                                </td>
                                                <td className={`px-4 py-3 text-right tabular-nums font-medium ${e.amount > 0 ? "text-success" : "text-error"}`}>
                                                    {formatSignedAmount(e.amount)}
                                                </td>
                                                <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(e.balanceAfter)}</td>
                                                <td className="px-4 py-3">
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
                                                        <button onClick={() => openChargeDetail(e.referenceId!)} className="font-mono text-[14px] text-primary hover:underline">충전 {e.referenceId.slice(-8)}</button>
                                                    ) : <span className="text-muted">-</span>}
                                                </td>
                                                <td className="px-4 py-3 text-foreground-secondary">{e.description ?? "-"}</td>
                                                <td className="px-5 py-3 tabular-nums text-muted">{formatDateTime(e.createdAt)}</td>
                                                <td className="w-24 px-3 py-3 text-center">
                                                    {e.referenceType !== "reversal" && (
                                                        <button onClick={() => handleReverse([e.id])} disabled={reverseLoading}
                                                            className="rounded px-2 py-1 text-[12px] text-error hover:bg-error/5 disabled:opacity-40">
                                                            역분개
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Paginator p={ledPagination} onPage={fetchLedger} />
                    </div>
                </>
            )}

            {/* 수동 조정 모달 */}
            {adjustOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setAdjustOpen(false)} />
                    <div className="relative z-10 w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-background shadow-xl">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-lg font-medium text-heading">수동 잔액 조정</h2>
                            <button onClick={() => setAdjustOpen(false)} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-6">
                            {adjustError && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{adjustError}</div>}
                            <div className="mb-4">
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">대상</label>
                                <p className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] text-foreground">
                                    {balances.find((b) => b.clientId === adjustForm.clientId)?.clientName ?? adjustForm.clientId}
                                    <span className="ml-1.5 text-muted">({adjustForm.clientType === "distributor" ? "총판" : "클라이언트"})</span>
                                </p>
                            </div>
                            <div className="mb-4">
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">조정 금액 * <span className="font-normal text-muted">(양수: 충전, 음수: 차감)</span></label>
                                <input type="number" value={adjustForm.amount} onChange={(e) => setAdjustForm((p) => ({ ...p, amount: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                    placeholder="예: 50000 또는 -10000" />
                            </div>
                            <div className="mb-4">
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">사유 *</label>
                                <input type="text" value={adjustForm.description} onChange={(e) => setAdjustForm((p) => ({ ...p, description: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                    placeholder="조정 사유를 입력하세요" />
                            </div>
                            <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                                <button onClick={() => setAdjustOpen(false)} className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                                <button onClick={handleAdjust} disabled={adjustLoading || !adjustForm.clientId || !adjustForm.amount || !adjustForm.description}
                                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {adjustLoading ? "처리중..." : "조정 실행"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <OrderDetailModal
                orderId={detailOrderId}
                onClose={closeOrderDetail}
                onUpdated={() => fetchLedger(ledPagination.page)}
                onOpenAllocations={openAllocations}
            />
            {allocOrderId && (
                <AllocationsModal
                    orderId={allocOrderId}
                    onClose={closeAllocations}
                    onChanged={() => fetchLedger(ledPagination.page)}
                />
            )}
            <ChargeDetailModal chargeId={detailChargeId} onClose={closeChargeDetail} onUpdated={() => fetchLedger(ledPagination.page)} readOnly />
        </div>
    );
}
