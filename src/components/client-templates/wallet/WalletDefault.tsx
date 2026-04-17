"use client";

import {
    type WalletViewProps, TYPE_LABELS, formatSigned, formatBal, formatDT, WalletPaginator,
} from "./wallet-shared";

export function WalletDefault({ balance, entries, pagination, loading, onPage, openOrderDetail, openChargeDetail }: WalletViewProps) {
    return (
        <>
            {/* 잔액 요약 4카드 */}
            <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-muted">사용 가능</p>
                    <p className="mt-1 text-xl tabular-nums font-medium text-heading">{balance ? formatBal(balance.available) : "-"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-muted">총 충전</p>
                    <p className="mt-1 text-xl tabular-nums font-medium text-success">{balance ? formatBal(balance.totalCharged) : "-"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-muted">총 사용</p>
                    <p className="mt-1 text-xl tabular-nums font-medium text-foreground">{balance ? formatBal(balance.totalUsed) : "-"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-muted">총 환불</p>
                    <p className="mt-1 text-xl tabular-nums font-medium text-muted">{balance ? formatBal(balance.totalRefunded) : "-"}</p>
                </div>
            </div>

            {/* 원장 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">유형</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">잔액</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">참조</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">설명</th>
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">일시</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : entries.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">거래 내역이 없습니다</td></tr>
                            ) : entries.map((e, idx) => {
                                const t = TYPE_LABELS[e.type] ?? { label: e.type, className: "text-foreground" };
                                return (
                                    <tr key={e.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`text-[14px] font-medium ${t.className}`}>{t.label}</span>
                                        </td>
                                        <td className={`px-4 py-3 text-right tabular-nums font-medium ${e.amount > 0 ? "text-success" : "text-error"}`}>
                                            {formatSigned(e.amount)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatBal(e.balanceAfter)}</td>
                                        <td className="px-4 py-3 text-foreground-secondary">
                                            {e.referenceType === "order" && e.referenceId ? (
                                                <div>
                                                    <button onClick={() => openOrderDetail(e.referenceId!)} className="text-left text-[14px] text-primary hover:underline">
                                                        {e.productTitle ?? `주문 #${e.referenceId}`}
                                                    </button>
                                                    {e.orderUnitPrice != null && e.orderQuantity != null && (
                                                        <p className="text-[12px] tabular-nums text-muted">{e.orderUnitPrice.toLocaleString()}원 × {e.orderQuantity.toLocaleString()}</p>
                                                    )}
                                                    {e.keyword && <p className="text-[12px] text-muted">키워드: <span className="text-foreground">{e.keyword}</span></p>}
                                                </div>
                                            ) : e.referenceType === "charge_request" && e.referenceId ? (
                                                <button onClick={() => openChargeDetail(e.referenceId!)} className="font-mono text-[14px] text-primary hover:underline">
                                                    충전 {e.referenceId.slice(-8)}
                                                </button>
                                            ) : "-"}
                                        </td>
                                        <td className="px-4 py-3 text-foreground-secondary">{e.description ?? "-"}</td>
                                        <td className="px-5 py-3 tabular-nums text-foreground">{formatDT(e.createdAt)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <WalletPaginator pagination={pagination} onPage={onPage} />
            </div>
        </>
    );
}
