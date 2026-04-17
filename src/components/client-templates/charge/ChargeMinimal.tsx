"use client";

import { type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, ChargePaginator } from "./charge-shared";

export function ChargeMinimal({ charges, pagination, loading, onPage }: ChargeViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border text-left text-foreground-secondary">
                            <th className="px-5 py-3 font-medium">ID</th>
                            <th className="px-4 py-3 text-right font-medium">충전액</th>
                            <th className="px-4 py-3 text-right font-medium">VAT</th>
                            <th className="px-4 py-3 text-right font-medium">총액</th>
                            <th className="px-4 py-3 text-center font-medium">상태</th>
                            <th className="px-5 py-3 text-right font-medium">요청일</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {loading ? (
                            <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                        ) : charges.length === 0 ? (
                            <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">충전 요청이 없습니다</td></tr>
                        ) : charges.map((c, idx) => {
                            const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                            return (
                                <tr key={c.id} className="hover:bg-background-secondary">
                                    <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                    <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{formatAmt(c.supplyAmount)}</td>
                                    <td className="px-4 py-3 text-right tabular-nums text-muted">{formatAmt(c.vatAmount)}</td>
                                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-foreground">{formatAmt(c.totalAmount)}</td>
                                    <td className="px-4 py-3 text-center"><span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${st.className}`}>{st.label}</span></td>
                                    <td className="px-5 py-3 text-right tabular-nums text-[12px] text-muted">{formatDate(c.createdAt)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <ChargePaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}
