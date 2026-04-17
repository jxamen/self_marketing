"use client";

export type WalletBalance = {
    available: number;
    totalCharged: number;
    totalUsed: number;
    totalRefunded: number;
};

export type WalletEntry = {
    id: string;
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

export type WalletPagination = { total: number; page: number; per_page: number; total_pages: number };

export type WalletViewProps = {
    balance: WalletBalance | null;
    entries: WalletEntry[];
    pagination: WalletPagination;
    loading: boolean;
    onPage: (n: number) => void;
    openOrderDetail: (id: string) => void;
    openChargeDetail: (id: string) => void;
};

export const TYPE_LABELS: Record<string, { label: string; className: string }> = {
    CHARGE: { label: "충전", className: "text-success" },
    ORDER_DEBIT: { label: "주문 차감", className: "text-error" },
    REFUND: { label: "환불", className: "text-primary" },
    ADJUSTMENT: { label: "수동 조정", className: "text-warning" },
};

export const formatSigned = (n: number) => (n > 0 ? "+" : "") + n.toLocaleString("ko-KR") + "원";
export const formatBal = (n: number) => n.toLocaleString("ko-KR") + "원";
export const formatDT = (d: string) => {
    const dt = new Date(d);
    const yy = String(dt.getFullYear()).slice(2);
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    const hh = String(dt.getHours()).padStart(2, "0");
    const mi = String(dt.getMinutes()).padStart(2, "0");
    return `${yy}.${mm}.${dd} ${hh}:${mi}`;
};

export function WalletPaginator({ pagination, onPage }: { pagination: WalletPagination; onPage: (n: number) => void }) {
    if (pagination.total_pages <= 1) return null;
    return (
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
            <p className="text-[14px] text-muted">전체 {pagination.total}건</p>
            <div className="flex items-center gap-1">
                <button disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}
                    className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                <button disabled={pagination.page >= pagination.total_pages} onClick={() => onPage(pagination.page + 1)}
                    className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
            </div>
        </div>
    );
}
