"use client";

import {
    type WalletViewProps, TYPE_LABELS, formatSigned, formatBal, formatDT, WalletPaginator,
} from "./wallet-shared";

export function WalletDashboard({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <>
            {/* 히어로 + 서브 스탯 */}
            <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-hover p-6 text-primary-foreground shadow-lg lg:col-span-2">
                    <p className="text-[13px] opacity-80">사용 가능 포인트</p>
                    <p className="mt-1 text-4xl font-bold tabular-nums">{balance ? formatBal(balance.available) : "-"}</p>
                    <p className="mt-4 text-[13px] opacity-80">
                        총 충전 <span className="font-semibold">{balance ? formatBal(balance.totalCharged) : "-"}</span>
                        <span className="mx-2 opacity-40">·</span>
                        사용률 <span className="font-semibold">
                            {balance && balance.totalCharged > 0 ? `${Math.round((balance.totalUsed / balance.totalCharged) * 100)}%` : "-"}
                        </span>
                    </p>
                    <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
                    <div className="absolute -bottom-20 right-32 h-32 w-32 rounded-full bg-white/5" />
                </div>
                <div className="grid grid-cols-1 gap-3">
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[13px] text-muted">총 사용</p>
                        <p className="mt-0.5 text-[18px] tabular-nums font-semibold text-error">{balance ? formatBal(balance.totalUsed) : "-"}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[13px] text-muted">총 환불</p>
                        <p className="mt-0.5 text-[18px] tabular-nums font-semibold text-primary">{balance ? formatBal(balance.totalRefunded) : "-"}</p>
                    </div>
                </div>
            </div>

            {/* 원장 타임라인 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="border-b border-border px-5 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">거래 내역</h2>
                </div>
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-10 text-center text-[14px] text-muted">로딩 중...</li>
                    ) : entries.length === 0 ? (
                        <li className="px-5 py-10 text-center text-[14px] text-muted">거래 내역이 없습니다</li>
                    ) : entries.map((e) => {
                        const t = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                        return (
                            <li key={e.id} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-background-secondary">
                                <span className={`w-20 flex-shrink-0 text-[13px] font-semibold ${t.className}`}>{t.label}</span>
                                <div className="min-w-0 flex-1">
                                    {e.referenceType === "order" && e.referenceId ? (
                                        <button onClick={() => openOrderDetail(e.referenceId!)} className="truncate text-left font-medium text-heading hover:text-primary">
                                            {e.productTitle ?? `주문 #${e.referenceId}`}
                                        </button>
                                    ) : e.referenceType === "charge_request" && e.referenceId ? (
                                        <button onClick={() => openChargeDetail(e.referenceId!)} className="truncate text-left font-medium text-heading hover:text-primary">
                                            충전 {e.referenceId.slice(-8)}
                                        </button>
                                    ) : (
                                        <span className="truncate font-medium text-heading">{e.description ?? "-"}</span>
                                    )}
                                    <p className="text-[12px] tabular-nums text-muted">{formatDT(e.createdAt)}</p>
                                </div>
                                <div className="text-right">
                                    <p className={`tabular-nums font-semibold ${e.amount > 0 ? "text-success" : "text-error"}`}>{formatSigned(e.amount)}</p>
                                    <p className="text-[12px] tabular-nums text-muted">잔액 {formatBal(e.balanceAfter)}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
        </>
    );
}
