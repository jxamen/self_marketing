"use client";

export type ChargeItem = {
    id: string;
    supplyAmount: number;
    vatAmount: number;
    totalAmount: number;
    status: string;
    paymentConfirmed: number;
    invoiceIssued: number;
    approved: number;
    memo: string | null;
    createdAt: string;
};

export type ChargePagination = { total: number; page: number; per_page: number; total_pages: number };

export type ChargeSummary = {
    supply: number; vat: number;
    confirmedSupply: number; confirmedVat: number;
    unconfirmedSupply: number; unconfirmedVat: number;
};

export type ChargeViewProps = {
    charges: ChargeItem[];
    pagination: ChargePagination;
    loading: boolean;
    summary: ChargeSummary;
    onPage: (n: number) => void;
};

export const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    pending: { label: "대기", className: "bg-warning/10 text-warning" },
    processing: { label: "처리중", className: "bg-primary/10 text-primary" },
    approved: { label: "승인", className: "bg-success/10 text-success" },
    canceled: { label: "취소", className: "bg-error/10 text-error" },
    refunded: { label: "환불", className: "bg-muted/10 text-muted" },
};

export const formatAmt = (n: number) => n.toLocaleString("ko-KR") + "원";
export const formatDate = (d: string) => new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

export function CheckDot({ checked }: { checked: boolean }) {
    return <span className={`inline-block h-3 w-3 rounded-full ${checked ? "bg-success" : "bg-border"}`} />;
}

export function ChargePaginator({ pagination, onPage }: { pagination: ChargePagination; onPage: (n: number) => void }) {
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
