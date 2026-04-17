"use client";

export type DistributorBank = {
    name?: string;
    bankName?: string | null;
    bankAccount?: string | null;
    bankHolder?: string | null;
} | null;

export type ChargeModalProps = {
    open: boolean;
    onClose: () => void;
    amount: string;
    setAmount: (v: string) => void;
    memo: string;
    setMemo: (v: string) => void;
    creating: boolean;
    error: string;
    onSubmit: () => void;
    distributor: DistributorBank;
    copied: "account" | "amount" | null;
    onCopy: (text: string, key: "account" | "amount") => void;
};

export function computeAmounts(amount: string) {
    const n = Number(amount) || 0;
    const supply = n;
    const vat = Math.round(n * 0.1);
    const total = supply + vat;
    return { supply, vat, total };
}

export function formatWon(n: number) {
    return n.toLocaleString("ko-KR") + "원";
}

export function CloseButton({ onClose }: { onClose: () => void }) {
    return (
        <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary" aria-label="닫기">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
            </svg>
        </button>
    );
}

export function CopyBtn({
    onClick, copied, label = "복사", className = "",
}: {
    onClick: () => void;
    copied: boolean;
    label?: string;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-md border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary hover:text-foreground ${className}`}
        >
            {copied ? "복사됨" : label}
        </button>
    );
}
