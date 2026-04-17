export type Balance = { available: number; totalCharged: number; totalUsed: number; totalRefunded?: number };
export type Order = {
    id: number;
    productTitle: string | null;
    totalPrice: number;
    status: string;
    createdAt: string;
};

export const STATUS_LABELS: Record<string, string> = {
    pending: "대기", reserved: "예약", running: "진행", completed: "종료", canceled: "취소", refunded: "환불",
};
export const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning", reserved: "bg-primary/10 text-primary",
    running: "bg-info/10 text-info", completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted", refunded: "bg-error/10 text-error",
};

export const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
export const formatAmt = (n: number) => n.toLocaleString("ko-KR") + "원";
