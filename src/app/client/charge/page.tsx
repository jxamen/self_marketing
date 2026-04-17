"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { ChargeDefault } from "@/components/client-templates/charge/ChargeDefault";
import { ChargeCardList } from "@/components/client-templates/charge/ChargeCardList";
import { ChargeCompact } from "@/components/client-templates/charge/ChargeCompact";
import { ChargeSplit } from "@/components/client-templates/charge/ChargeSplit";
import { ChargeMinimal } from "@/components/client-templates/charge/ChargeMinimal";
import { ChargeKanban } from "@/components/client-templates/charge/ChargeKanban";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import type { ChargeItem, ChargePagination } from "@/components/client-templates/charge/charge-shared";
import { ChargeModalDefault } from "@/components/client-templates/charge-modal/ChargeModalDefault";
import { ChargeModalSplit } from "@/components/client-templates/charge-modal/ChargeModalSplit";
import { ChargeModalReceipt } from "@/components/client-templates/charge-modal/ChargeModalReceipt";
import { ChargeModalStepped } from "@/components/client-templates/charge-modal/ChargeModalStepped";
import { ChargeModalCompact } from "@/components/client-templates/charge-modal/ChargeModalCompact";
import { ChargeModalDark } from "@/components/client-templates/charge-modal/ChargeModalDark";

type Charge = ChargeItem;
type Pagination = ChargePagination;

export default function ClientChargePage() {
    const [charges, setCharges] = useState<Charge[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", dateFrom: "", dateTo: "" });
    const templates = useClientTemplates();

    // 충전 요청 모달
    const [createOpen, setCreateOpen] = useState(false);
    const [amount, setAmount] = useState("");
    const [memo, setMemo] = useState("");
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");
    const [distributor, setDistributor] = useState<{ name?: string; bankName?: string | null; bankAccount?: string | null; bankHolder?: string | null } | null>(null);
    const [copied, setCopied] = useState<"account" | "amount" | null>(null);

    useEffect(() => {
        (async () => {
            try {
                const res = await apiFetch("/api/v1/client/distributor");
                const json = await res.json() as { data?: typeof distributor };
                if (json.data) setDistributor(json.data);
            } catch { /* */ }
        })();
    }, []);

    const copyText = async (text: string, key: "account" | "amount") => {
        let success = false;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                success = true;
            }
        } catch { /* fallback below */ }
        if (!success) {
            // HTTP(비보안) 컨텍스트용 폴백
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.top = "0";
            ta.style.left = "0";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            try { success = document.execCommand("copy"); } catch { /* */ }
            document.body.removeChild(ta);
        }
        if (success) {
            setCopied(key);
            setTimeout(() => setCopied(null), 1500);
        } else {
            alert(`복사 실패. 수동으로 복사하세요:\n${text}`);
        }
    };

    const fetchCharges = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.status) params.set("status", filters.status);
            if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
            if (filters.dateTo) params.set("dateTo", filters.dateTo);
            const res = await apiFetch(`/api/v1/client/charges?${params}`);
            const json = await res.json() as { data?: Charge[]; pagination?: Pagination };
            if (json.data) {
                setCharges(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch { /* */ }
        finally { setLoading(false); }
    }, [filters]);

    useEffect(() => { fetchCharges(); }, [fetchCharges]);

    const handleCreate = async () => {
        setCreating(true);
        setError("");
        try {
            const res = await apiFetch("/api/v1/client/charges", {
                method: "POST",
                body: JSON.stringify({ supplyAmount: Number(amount), memo: memo || undefined }),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                setError(json.error?.message ?? "충전 요청에 실패했습니다");
                return;
            }
            setCreateOpen(false);
            setAmount("");
            setMemo("");
            fetchCharges();
        } catch { setError("네트워크 오류"); }
        finally { setCreating(false); }
    };

    // 합계
    const summary = useMemo(() => {
        const supply = charges.reduce((s, c) => s + c.supplyAmount, 0);
        const vat = charges.reduce((s, c) => s + c.vatAmount, 0);
        const confirmedSupply = charges.filter((c) => c.paymentConfirmed).reduce((s, c) => s + c.supplyAmount, 0);
        const confirmedVat = charges.filter((c) => c.paymentConfirmed).reduce((s, c) => s + c.vatAmount, 0);
        return { supply, vat, confirmedSupply, confirmedVat, unconfirmedSupply: supply - confirmedSupply, unconfirmedVat: vat - confirmedVat };
    }, [charges]);

    return (
        <TemplateColorScope slot="charge">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background-secondary p-6">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">충전 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">충전 요청 내역을 확인하고 새 충전을 요청합니다</p>
                </div>
                <button onClick={() => setCreateOpen(true)}
                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 충전 요청
                </button>
            </div>


            {/* 필터 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="pending">대기</option>
                    <option value="processing">처리중</option>
                    <option value="approved">승인</option>
                    <option value="canceled">취소</option>
                </select>
                <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                <span className="text-muted">~</span>
                <input type="date" value={filters.dateTo} onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
            </div>

            {/* Variant 렌더 */}
            {(() => {
                const viewProps = { charges, pagination, loading, summary, onPage: fetchCharges };
                if (templates.charge === "card-list") return <ChargeCardList {...viewProps} />;
                if (templates.charge === "compact") return <ChargeCompact {...viewProps} />;
                if (templates.charge === "split") return <ChargeSplit {...viewProps} />;
                if (templates.charge === "minimal") return <ChargeMinimal {...viewProps} />;
                if (templates.charge === "kanban") return <ChargeKanban {...viewProps} />;
                return <ChargeDefault {...viewProps} />;
            })()}

            {/* 충전 요청 모달 (템플릿 변형 6종) */}
            {(() => {
                const modalProps = {
                    open: createOpen,
                    onClose: () => setCreateOpen(false),
                    amount, setAmount,
                    memo, setMemo,
                    creating, error,
                    onSubmit: handleCreate,
                    distributor,
                    copied,
                    onCopy: copyText,
                };
                const variant = templates["charge-modal"];
                if (variant === "split") return <ChargeModalSplit {...modalProps} />;
                if (variant === "receipt") return <ChargeModalReceipt {...modalProps} />;
                if (variant === "stepped") return <ChargeModalStepped {...modalProps} />;
                if (variant === "compact") return <ChargeModalCompact {...modalProps} />;
                if (variant === "dark") return <ChargeModalDark {...modalProps} />;
                return <ChargeModalDefault {...modalProps} />;
            })()}
        </div>
        </TemplateColorScope>
    );
}
