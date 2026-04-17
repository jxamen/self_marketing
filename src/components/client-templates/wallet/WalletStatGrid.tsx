"use client";

import type { WalletViewProps } from "./wallet-shared";
import { TYPE_LABELS, formatBal, formatSigned, formatDT, WalletPaginator } from "./wallet-shared";

export function WalletStatGrid({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="사용 가능" value={balance ? formatBal(balance.available) : "-"} accent />
                <Stat label="누적 충전" value={balance ? formatBal(balance.totalCharged) : "-"} />
                <Stat label="누적 사용" value={balance ? formatBal(balance.totalUsed) : "-"} />
                <Stat label="누적 환불" value={balance ? formatBal(balance.totalRefunded) : "-"} />
            </div>
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary text-left text-foreground-secondary">
                                <th className="px-5 py-3 font-medium">유형</th>
                                <th className="px-4 py-3 font-medium">설명</th>
                                <th className="px-4 py-3 text-right font-medium">금액</th>
                                <th className="px-4 py-3 text-right font-medium">잔액</th>
                                <th className="px-5 py-3 text-right font-medium">일시</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={5} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : entries.length === 0 ? (
                                <tr><td colSpan={5} className="px-5 py-12 text-center text-muted">내역이 없습니다</td></tr>
                            ) : entries.map((e) => {
                                const tt = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                                const onClick = e.referenceType === "order" && e.referenceId
                                    ? () => openOrderDetail(e.referenceId!)
                                    : e.referenceType === "charge" && e.referenceId
                                        ? () => openChargeDetail(e.referenceId!)
                                        : undefined;
                                return (
                                    <tr key={e.id} className={onClick ? "cursor-pointer hover:bg-background-secondary" : ""} onClick={onClick}>
                                        <td className="px-5 py-3"><span className={`text-[12px] font-semibold ${tt.className}`}>{tt.label}</span></td>
                                        <td className="px-4 py-3 truncate text-foreground">{e.productTitle ?? e.description ?? "-"}</td>
                                        <td className={`px-4 py-3 text-right tabular-nums font-semibold ${e.amount >= 0 ? "text-success" : "text-error"}`}>{formatSigned(e.amount)}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-muted">{formatBal(e.balanceAfter)}</td>
                                        <td className="px-5 py-3 text-right tabular-nums text-[12px] text-muted">{formatDT(e.createdAt)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
        </div>
    );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
    return (
        <div className={`rounded-xl border p-4 ${accent ? "border-primary/30 bg-primary/5" : "border-border bg-background"}`}>
            <p className="text-[12px] text-muted">{label}</p>
            <p className={`mt-1 text-[20px] font-bold tabular-nums ${accent ? "text-primary" : "text-heading"}`}>{value}</p>
        </div>
    );
}
