"use client";

export type OrdersListItem = {
    id: number;
    productTitle: string | null;
    productType: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    status: string;
    createdAt: string;
    startDate: string | null;
    endDate: string | null;
    dailyQty: string | null;
    keyword: string | null;
};

export type OrdersListPagination = { total: number; page: number; per_page: number; total_pages: number };

export type OrdersListViewProps = {
    orders: OrdersListItem[];
    pagination: OrdersListPagination;
    loading: boolean;
    onPage: (n: number) => void;
};

export const STATUS_LABELS: Record<string, string> = {
    pending: "대기", reserved: "예약", running: "진행", completed: "종료", canceled: "취소", refunded: "환불",
};
export const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning", reserved: "bg-primary/10 text-primary",
    running: "bg-info/10 text-info", completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted", refunded: "bg-error/10 text-error",
};

export const formatOrderDate = (iso: string) =>
    new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

export function OrdersPaginator({ pagination, onPage }: { pagination: OrdersListPagination; onPage: (n: number) => void }) {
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
