"use client";

import {
    type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, ChargePaginator,
} from "./charge-shared";

export function ChargeCardList({ charges, pagination, loading, summary, onPage }: ChargeViewProps) {
    return (
        <>
            {/* 큰 요약 배너 */}
            <div className="mb-5 rounded-2xl bg-gradient-to-br from-primary to-primary-hover p-6 text-primary-foreground">
                <p className="text-[13px] opacity-80">총 충전 신청액</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{formatAmt(summary.supply)}</p>
                <div className="mt-4 flex gap-6 text-[13px]">
                    <div>
                        <p className="opacity-80">입금 확인</p>
                        <p className="font-semibold tabular-nums">{formatAmt(summary.confirmedSupply)}</p>
                    </div>
                    <div className="h-10 w-px bg-white/20" />
                    <div>
                        <p className="opacity-80">미입금</p>
                        <p className="font-semibold tabular-nums">{formatAmt(summary.unconfirmedSupply)}</p>
                    </div>
                </div>
            </div>

            {/* 카드 리스트 */}
            {loading ? (
                <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">로딩 중...</div>
            ) : charges.length === 0 ? (
                <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">충전 요청이 없습니다</div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {charges.map((c) => {
                        const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                        return (
                            <div key={c.id} className="rounded-xl border border-border bg-background p-5">
                                <div className="flex items-center justify-between">
                                    <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${st.className}`}>{st.label}</span>
                                    <span className="text-[12px] tabular-nums text-muted">{formatDate(c.createdAt)}</span>
                                </div>
                                <p className="mt-3 text-[22px] font-bold tabular-nums text-heading">{formatAmt(c.supplyAmount)}</p>
                                <p className="mt-0.5 text-[12px] tabular-nums text-muted">+ VAT {formatAmt(c.vatAmount)}</p>
                                <div className="mt-4 flex items-center gap-4 text-[12px]">
                                    <div className="flex items-center gap-1">
                                        <span className={`h-2 w-2 rounded-full ${c.approved ? "bg-success" : "bg-border"}`} />
                                        <span className={c.approved ? "text-foreground" : "text-muted"}>승인</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <span className={`h-2 w-2 rounded-full ${c.paymentConfirmed ? "bg-success" : "bg-border"}`} />
                                        <span className={c.paymentConfirmed ? "text-foreground" : "text-muted"}>입금</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <span className={`h-2 w-2 rounded-full ${c.invoiceIssued ? "bg-success" : "bg-border"}`} />
                                        <span className={c.invoiceIssued ? "text-foreground" : "text-muted"}>계산서</span>
                                    </div>
                                </div>
                                {c.memo && <p className="mt-3 border-t border-border-light pt-3 text-[13px] text-foreground-secondary">{c.memo}</p>}
                            </div>
                        );
                    })}
                </div>
            )}
            {pagination.total_pages > 1 && (
                <div className="mt-4 rounded-xl border border-border bg-background">
                    <ChargePaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </>
    );
}
