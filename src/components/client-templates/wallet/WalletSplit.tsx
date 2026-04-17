"use client";

import type { WalletViewProps } from "./wallet-shared";
import { TYPE_LABELS, formatBal, formatSigned, formatDT, WalletPaginator } from "./wallet-shared";

export function WalletSplit({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* 좌: 잔액 카드 */}
            <div className="lg:col-span-1">
                <div className="sticky top-20 rounded-2xl bg-gradient-to-br from-primary to-primary-hover p-6 text-primary-foreground shadow-lg">
                    <p className="text-[13px] opacity-90">사용 가능 포인트</p>
                    <p className="mt-1 text-[36px] font-bold tabular-nums">{balance ? balance.available.toLocaleString() : "-"}</p>
                    <p className="mt-1 text-[12px] opacity-80">P</p>
                    <div className="mt-5 space-y-2 border-t border-white/20 pt-4 text-[13px]">
                        <Row label="누적 충전" value={balance ? formatBal(balance.totalCharged) : "-"} />
                        <Row label="누적 사용" value={balance ? formatBal(balance.totalUsed) : "-"} />
                        <Row label="누적 환불" value={balance ? formatBal(balance.totalRefunded) : "-"} />
                    </div>
                </div>
            </div>
            {/* 우: 내역 */}
            <div className="lg:col-span-2 rounded-xl border border-border bg-background">
                <h2 className="border-b border-border px-5 py-4 text-[15px] font-semibold text-heading">최근 내역</h2>
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</li>
                    ) : entries.length === 0 ? (
                        <li className="px-5 py-12 text-center text-[14px] text-muted">내역이 없습니다</li>
                    ) : entries.map((e) => {
                        const tt = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                        const onClick = e.referenceType === "order" && e.referenceId
                            ? () => openOrderDetail(e.referenceId!)
                            : e.referenceType === "charge" && e.referenceId
                                ? () => openChargeDetail(e.referenceId!)
                                : undefined;
                        return (
                            <li key={e.id} className={`flex items-center gap-3 px-5 py-3 ${onClick ? "cursor-pointer hover:bg-background-secondary" : ""}`} onClick={onClick}>
                                <span className={`rounded-md bg-background-secondary px-2 py-0.5 text-[11px] font-semibold ${tt.className}`}>{tt.label}</span>
                                <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{e.productTitle ?? e.description ?? "-"}</span>
                                <span className={`w-28 text-right text-[14px] font-semibold tabular-nums ${e.amount >= 0 ? "text-success" : "text-error"}`}>{formatSigned(e.amount)}</span>
                                <span className="hidden w-32 text-right text-[12px] tabular-nums text-muted md:inline">{formatDT(e.createdAt)}</span>
                            </li>
                        );
                    })}
                </ul>
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between">
            <span className="opacity-80">{label}</span>
            <span className="tabular-nums">{value}</span>
        </div>
    );
}
