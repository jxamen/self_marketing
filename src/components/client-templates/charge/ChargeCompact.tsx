"use client";

import {
    type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, ChargePaginator,
} from "./charge-shared";

export function ChargeCompact({ charges, pagination, loading, summary, onPage }: ChargeViewProps) {
    return (
        <>
            {/* 요약 한 줄 */}
            <div className="mb-4 flex flex-wrap items-center gap-6 rounded-lg border border-border bg-background px-5 py-3 text-[13px]">
                <span>신청 <span className="tabular-nums font-semibold text-heading">{formatAmt(summary.supply)}</span></span>
                <span>입금 <span className="tabular-nums font-semibold text-success">{formatAmt(summary.confirmedSupply)}</span></span>
                <span>미입금 <span className="tabular-nums font-semibold text-warning">{formatAmt(summary.unconfirmedSupply)}</span></span>
            </div>

            <div className="rounded-lg border border-border bg-background">
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">로딩 중...</li>
                    ) : charges.length === 0 ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">충전 요청이 없습니다</li>
                    ) : charges.map((c) => {
                        const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                        return (
                            <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                                <span className="w-20 tabular-nums text-muted">{formatDate(c.createdAt)}</span>
                                <span className={`w-14 rounded px-2 py-0.5 text-center text-[11px] font-semibold ${st.className}`}>{st.label}</span>
                                <span className="flex-1 tabular-nums font-medium text-heading">{formatAmt(c.supplyAmount)}</span>
                                <span className="w-20 text-right tabular-nums text-[12px] text-muted">VAT {formatAmt(c.vatAmount)}</span>
                                <span className={`h-2 w-2 rounded-full ${c.approved ? "bg-success" : "bg-border"}`} title="승인" />
                                <span className={`h-2 w-2 rounded-full ${c.paymentConfirmed ? "bg-success" : "bg-border"}`} title="입금" />
                                <span className={`h-2 w-2 rounded-full ${c.invoiceIssued ? "bg-success" : "bg-border"}`} title="계산서" />
                                <span className="w-32 truncate text-[12px] text-foreground-secondary">{c.memo ?? "-"}</span>
                            </li>
                        );
                    })}
                </ul>
                <ChargePaginator pagination={pagination} onPage={onPage} />
            </div>
        </>
    );
}
