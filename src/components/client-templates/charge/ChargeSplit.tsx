"use client";

import { type ChargeViewProps, STATUS_LABELS, formatAmt, formatDate, ChargePaginator } from "./charge-shared";

export function ChargeSplit({ charges, pagination, loading, summary, onPage }: ChargeViewProps) {
    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-1">
                <div className="sticky top-20 space-y-3">
                    <StatCard label="충전 신청액" supply={summary.supply} vat={summary.vat} />
                    <StatCard label="입금 확인액" supply={summary.confirmedSupply} vat={summary.confirmedVat} accent="success" />
                    <StatCard label="미입금액" supply={summary.unconfirmedSupply} vat={summary.unconfirmedVat} accent="warning" />
                </div>
            </div>
            <div className="lg:col-span-2 rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary text-left text-foreground-secondary">
                                <th className="px-5 py-3 font-medium">ID</th>
                                <th className="px-4 py-3 text-right font-medium">충전액</th>
                                <th className="px-4 py-3 text-center font-medium">상태</th>
                                <th className="px-5 py-3 text-right font-medium">요청일</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={4} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : charges.length === 0 ? (
                                <tr><td colSpan={4} className="px-5 py-12 text-center text-muted">충전 요청이 없습니다</td></tr>
                            ) : charges.map((c, idx) => {
                                const st = STATUS_LABELS[c.status] ?? { label: c.status, className: "bg-muted/10 text-muted" };
                                return (
                                    <tr key={c.id} className="hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                        <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{formatAmt(c.supplyAmount)}</td>
                                        <td className="px-4 py-3 text-center"><span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${st.className}`}>{st.label}</span></td>
                                        <td className="px-5 py-3 text-right tabular-nums text-[12px] text-muted">{formatDate(c.createdAt)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <ChargePaginator pagination={pagination} onPage={onPage} />
            </div>
        </div>
    );
}

function StatCard({ label, supply, vat, accent }: { label: string; supply: number; vat: number; accent?: "success" | "warning" }) {
    const cls = accent === "success" ? "border-success/30 bg-success/5" : accent === "warning" ? "border-warning/30 bg-warning/5" : "border-border bg-background";
    const txt = accent === "success" ? "text-success" : accent === "warning" ? "text-warning" : "text-heading";
    return (
        <div className={`rounded-xl border p-4 ${cls}`}>
            <p className="text-[13px] text-muted">{label}</p>
            <p className={`mt-1 text-[20px] font-bold tabular-nums ${txt}`}>{formatAmt(supply)}</p>
            <p className="text-[12px] tabular-nums text-muted">VAT {formatAmt(vat)}</p>
        </div>
    );
}
