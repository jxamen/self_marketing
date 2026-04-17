"use client";

import type { WalletViewProps } from "./wallet-shared";
import { TYPE_LABELS, formatBal, formatSigned, formatDT, WalletPaginator } from "./wallet-shared";

export function WalletMinimal({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <div>
            <div className="mb-6 flex items-baseline gap-3 border-b border-border pb-4">
                <span className="text-[13px] text-muted">잔액</span>
                <span className="text-[28px] font-bold tabular-nums text-heading">{balance ? balance.available.toLocaleString() : "-"}</span>
                <span className="text-[14px] text-muted">P</span>
            </div>
            <ul className="space-y-1">
                {loading ? (
                    <li className="px-2 py-12 text-center text-[14px] text-muted">로딩 중...</li>
                ) : entries.length === 0 ? (
                    <li className="px-2 py-12 text-center text-[14px] text-muted">내역이 없습니다</li>
                ) : entries.map((e) => {
                    const tt = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                    const onClick = e.referenceType === "order" && e.referenceId
                        ? () => openOrderDetail(e.referenceId!)
                        : e.referenceType === "charge" && e.referenceId
                            ? () => openChargeDetail(e.referenceId!)
                            : undefined;
                    return (
                        <li key={e.id} className={`flex items-center gap-3 rounded-lg px-2 py-2 ${onClick ? "cursor-pointer hover:bg-background-secondary" : ""}`} onClick={onClick}>
                            <span className={`w-16 text-[12px] font-semibold ${tt.className}`}>{tt.label}</span>
                            <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{e.productTitle ?? e.description ?? "-"}</span>
                            <span className={`tabular-nums text-[14px] font-medium ${e.amount >= 0 ? "text-success" : "text-error"}`}>{formatSigned(e.amount)}</span>
                            <span className="hidden w-32 text-right text-[11px] tabular-nums text-muted md:inline">{formatDT(e.createdAt)}</span>
                        </li>
                    );
                })}
            </ul>
            <div className="mt-4 border-t border-border-light">
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
            {balance && (
                <p className="mt-3 text-right text-[11px] tabular-nums text-muted">
                    충전 {formatBal(balance.totalCharged)} · 사용 {formatBal(balance.totalUsed)} · 환불 {formatBal(balance.totalRefunded)}
                </p>
            )}
        </div>
    );
}
