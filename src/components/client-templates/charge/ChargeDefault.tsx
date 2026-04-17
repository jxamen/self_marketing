"use client";

import {
    type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, CheckDot, ChargePaginator,
} from "./charge-shared";

export function ChargeDefault({ charges, pagination, loading, summary, onPage }: ChargeViewProps) {
    return (
        <>
            {!loading && charges.length > 0 && (
                <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">충전 신청액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-heading">{formatAmt(summary.supply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmt(summary.vat)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">입금 확인액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-success">{formatAmt(summary.confirmedSupply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmt(summary.confirmedVat)}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="text-[14px] text-muted">미입금액</p>
                        <p className="mt-1 text-lg tabular-nums font-medium text-warning">{formatAmt(summary.unconfirmedSupply)}</p>
                        <p className="text-[12px] tabular-nums text-muted">VAT {formatAmt(summary.unconfirmedVat)}</p>
                    </div>
                </div>
            )}

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">충전액</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">승인</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">입금</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">계산서</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">요청일</th>
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">메모</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : charges.length === 0 ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-muted">충전 요청이 없습니다</td></tr>
                            ) : charges.map((c, idx) => {
                                const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                                return (
                                    <tr key={c.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                        <td className="px-4 py-3 text-right">
                                            <p className="tabular-nums font-medium text-heading">{formatAmt(c.supplyAmount)}</p>
                                            <p className="text-[12px] tabular-nums text-muted">VAT {formatAmt(c.vatAmount)}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center"><CheckDot checked={!!c.approved} /></td>
                                        <td className="px-4 py-3 text-center"><CheckDot checked={!!c.paymentConfirmed} /></td>
                                        <td className="px-4 py-3 text-center"><CheckDot checked={!!c.invoiceIssued} /></td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${st.className}`}>{st.label}</span>
                                        </td>
                                        <td className="px-4 py-3 text-center tabular-nums text-foreground">{formatDate(c.createdAt)}</td>
                                        <td className="px-5 py-3 text-foreground-secondary">{c.memo ?? "-"}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <ChargePaginator pagination={pagination} onPage={onPage} />
            </div>
        </>
    );
}
