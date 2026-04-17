"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { OrderDetailModal, useOrderDetailModal } from "@/components/common/OrderDetailModal";
import { ChargeDetailModal, useChargeDetailModal } from "@/components/common/ChargeDetailModal";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { WalletDefault } from "@/components/client-templates/wallet/WalletDefault";
import { WalletDashboard } from "@/components/client-templates/wallet/WalletDashboard";
import { WalletCompact } from "@/components/client-templates/wallet/WalletCompact";
import { WalletSplit } from "@/components/client-templates/wallet/WalletSplit";
import { WalletStatGrid } from "@/components/client-templates/wallet/WalletStatGrid";
import { WalletMinimal } from "@/components/client-templates/wallet/WalletMinimal";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import type { WalletBalance, WalletEntry, WalletPagination } from "@/components/client-templates/wallet/wallet-shared";

type LedgerEntry = WalletEntry;
type Balance = WalletBalance;
type Pagination = WalletPagination;

export default function ClientWalletPage() {
    const { orderId: detailOrderId, openOrderDetail, closeOrderDetail } = useOrderDetailModal();
    const { chargeId: detailChargeId, openChargeDetail, closeChargeDetail } = useChargeDetailModal();
    const templates = useClientTemplates();

    const [balance, setBalance] = useState<Balance | null>(null);
    const [entries, setEntries] = useState<LedgerEntry[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    // 충전 요청 폼
    const [showChargeForm, setShowChargeForm] = useState(false);
    const [chargeAmount, setChargeAmount] = useState("");
    const [chargeMemo, setChargeMemo] = useState("");
    const [chargeLoading, setChargeLoading] = useState(false);
    const [chargeMsg, setChargeMsg] = useState("");

    useEffect(() => {
        apiFetch("/api/v1/client/balance")
            .then((r) => r.json() as Promise<{ data?: Balance }>)
            .then((json) => { if (json.data) setBalance(json.data); })
            .catch(() => {});
    }, []);

    const fetchLedger = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (typeFilter) params.set("type", typeFilter);
            if (search) params.set("search", search);
            const res = await apiFetch(`/api/v1/client/credit-ledger?${params}`);
            const json = await res.json() as { data?: LedgerEntry[]; pagination?: Pagination };
            if (json.data) {
                setEntries(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) { console.error("원장 로드 실패:", e); }
        finally { setLoading(false); }
    }, [typeFilter, search]);

    useEffect(() => { fetchLedger(); }, [fetchLedger]);

    const handleCharge = async () => {
        const amount = Number(chargeAmount);
        if (!amount || amount <= 0) { setChargeMsg("금액을 입력하세요"); return; }
        setChargeLoading(true);
        setChargeMsg("");
        try {
            const res = await apiFetch("/api/v1/client/charges", {
                method: "POST",
                body: JSON.stringify({ supplyAmount: amount, memo: chargeMemo || undefined }),
            });
            if (res.ok) {
                setChargeMsg("충전 요청이 접수되었습니다");
                setChargeAmount(""); setChargeMemo(""); setShowChargeForm(false);
            } else {
                const json = await res.json() as { error?: { message: string } };
                setChargeMsg(json.error?.message ?? "요청에 실패했습니다");
            }
        } catch { setChargeMsg("네트워크 오류"); }
        finally { setChargeLoading(false); }
    };

    return (
        <TemplateColorScope slot="wallet">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">포인트</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">잔액 및 거래 내역을 확인합니다</p>
                </div>
            </div>

            {/* 충전 요청 폼 */}
            {showChargeForm && (
                <div className="mb-5 rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-3 text-[15px] font-semibold text-heading">충전 요청</h2>
                    <div className="flex flex-wrap items-end gap-3">
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">충전 금액 (공급가액)</label>
                            <input type="number" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)}
                                placeholder="0" min={1}
                                className="w-48 rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">메모 (선택)</label>
                            <input type="text" value={chargeMemo} onChange={(e) => setChargeMemo(e.target.value)}
                                placeholder="메모"
                                className="w-48 rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <button onClick={handleCharge} disabled={chargeLoading}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {chargeLoading ? "처리 중..." : "요청하기"}
                        </button>
                    </div>
                    {chargeMsg && <p className="mt-2 text-[13px] text-primary">{chargeMsg}</p>}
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
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                        placeholder="상품명/설명 검색..."
                        className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setSearch(searchInput)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* Variant 렌더: 잔액 + 원장 */}
            {(() => {
                const viewProps = {
                    balance, entries, pagination, loading,
                    onPage: fetchLedger,
                    openOrderDetail,
                    openChargeDetail,
                };
                if (templates.wallet === "dashboard") return <WalletDashboard {...viewProps} />;
                if (templates.wallet === "compact") return <WalletCompact {...viewProps} />;
                if (templates.wallet === "split") return <WalletSplit {...viewProps} />;
                if (templates.wallet === "stat-grid") return <WalletStatGrid {...viewProps} />;
                if (templates.wallet === "minimal") return <WalletMinimal {...viewProps} />;
                return <WalletDefault {...viewProps} />;
            })()}

            <OrderDetailModal orderId={detailOrderId} onClose={closeOrderDetail} apiPrefix="/api/v1/client" />
            <ChargeDetailModal chargeId={detailChargeId} onClose={closeChargeDetail} apiPrefix="/api/v1/client" readOnly />
        </div>
        </TemplateColorScope>
    );
}
