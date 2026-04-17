"use client";

import {
    type WalletViewProps, TYPE_LABELS, formatSigned, formatBal, formatDT, WalletPaginator,
} from "./wallet-shared";

export function WalletCompact({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <>
            {/* 밸런스 한 줄 */}
            <div className="mb-5 flex flex-wrap items-center gap-6 rounded-lg border border-border bg-background px-5 py-4">
                <div>
                    <p className="text-[12px] text-muted">사용 가능</p>
                    <p className="mt-0.5 text-xl tabular-nums font-semibold text-heading">{balance ? formatBal(balance.available) : "-"}</p>
                </div>
                <div className="h-10 w-px bg-border" />
                <div>
                    <p className="text-[12px] text-muted">총 충전</p>
                    <p className="mt-0.5 text-[15px] tabular-nums text-success">{balance ? formatBal(balance.totalCharged) : "-"}</p>
                </div>
                <div>
                    <p className="text-[12px] text-muted">총 사용</p>
                    <p className="mt-0.5 text-[15px] tabular-nums text-error">{balance ? formatBal(balance.totalUsed) : "-"}</p>
                </div>
                <div>
                    <p className="text-[12px] text-muted">총 환불</p>
                    <p className="mt-0.5 text-[15px] tabular-nums text-muted">{balance ? formatBal(balance.totalRefunded) : "-"}</p>
                </div>
            </div>

            {/* 원장 컴팩트 */}
            <div className="rounded-lg border border-border bg-background">
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">로딩 중...</li>
                    ) : entries.length === 0 ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">거래 내역이 없습니다</li>
                    ) : entries.map((e) => {
                        const t = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                        return (
                            <li key={e.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-background-secondary">
                                <span className={`w-14 flex-shrink-0 font-medium ${t.className}`}>{t.label}</span>
                                <div className="min-w-0 flex-1">
                                    {e.referenceType === "order" && e.referenceId ? (
                                        <button onClick={() => openOrderDetail(e.referenceId!)} className="truncate text-left text-heading hover:text-primary">
                                            {e.productTitle ?? `주문 #${e.referenceId}`}
                                        </button>
                                    ) : e.referenceType === "charge_request" && e.referenceId ? (
                                        <button onClick={() => openChargeDetail(e.referenceId!)} className="truncate text-left text-heading hover:text-primary">
                                            충전 {e.referenceId.slice(-8)}
                                        </button>
                                    ) : (
                                        <span className="truncate text-foreground-secondary">{e.description ?? "-"}</span>
                                    )}
                                </div>
                                <span className={`w-24 text-right tabular-nums font-semibold ${e.amount > 0 ? "text-success" : "text-error"}`}>{formatSigned(e.amount)}</span>
                                <span className="w-24 text-right tabular-nums text-[12px] text-muted">{formatBal(e.balanceAfter)}</span>
                                <span className="w-24 text-right tabular-nums text-[12px] text-muted">{formatDT(e.createdAt)}</span>
                            </li>
                        );
                    })}
                </ul>
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
        </>
    );
}
