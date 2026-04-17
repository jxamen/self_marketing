"use client";

import { CloseButton, CopyBtn, computeAmounts, formatWon, type ChargeModalProps } from "./charge-modal-shared";

export function ChargeModalReceipt(p: ChargeModalProps) {
    if (!p.open) return null;
    const { supply, vat, total } = computeAmounts(p.amount);
    const accountLine = p.distributor?.bankAccount
        ? `${p.distributor.bankName ?? ""} ${p.distributor.bankAccount} ${p.distributor.bankHolder ?? ""}`.trim()
        : "";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={p.onClose} />
            <div className="relative z-10 w-[calc(100%-1rem)] max-w-lg rounded-md border-2 border-dashed border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b-2 border-dashed border-border px-6 py-4">
                    <div>
                        <p className="text-[11px] uppercase tracking-widest text-muted">Payment Request</p>
                        <h2 className="text-lg font-bold tracking-tight text-heading">충전 요청서</h2>
                    </div>
                    <CloseButton onClose={p.onClose} />
                </div>
                <div className="p-6 font-mono">
                    {p.error && <div className="mb-4 rounded bg-error/10 px-4 py-3 text-[13px] text-error">{p.error}</div>}

                    <div className="mb-4 space-y-2 text-[13px]">
                        <div className="flex items-center justify-between border-b border-dotted border-border pb-2">
                            <span className="text-muted">공급가액</span>
                            <input type="number" value={p.amount} onChange={(e) => p.setAmount(e.target.value)}
                                placeholder="0"
                                className="w-36 bg-transparent text-right tabular-nums text-foreground outline-none placeholder:text-muted/50 focus:underline" />
                        </div>
                        <div className="flex justify-between border-b border-dotted border-border pb-2">
                            <span className="text-muted">부가세 10%</span>
                            <span className="tabular-nums text-foreground">{formatWon(vat)}</span>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                            <span className="font-bold text-heading">TOTAL</span>
                            <div className="flex items-center gap-2">
                                <span className="tabular-nums text-xl font-bold text-primary">{formatWon(total)}</span>
                                {supply > 0 && <CopyBtn onClick={() => p.onCopy(String(total), "amount")} copied={p.copied === "amount"} />}
                            </div>
                        </div>
                    </div>

                    <div className="mb-4 border-t-2 border-dashed border-border pt-4 text-[13px]">
                        <div className="mb-2 flex items-center justify-between">
                            <span className="font-semibold text-heading">▸ 입금 계좌</span>
                            {p.distributor?.bankAccount && <CopyBtn onClick={() => p.onCopy(accountLine, "account")} copied={p.copied === "account"} label="복사" />}
                        </div>
                        {p.distributor?.bankAccount ? (
                            <div className="space-y-0.5 text-foreground">
                                <div>{p.distributor.bankName} / {p.distributor.bankHolder}</div>
                                <div className="tabular-nums text-base font-semibold text-primary">{p.distributor.bankAccount}</div>
                            </div>
                        ) : <p className="text-muted">등록된 계좌가 없습니다.</p>}
                    </div>

                    <div className="mb-4">
                        <label className="mb-1 block text-[12px] uppercase tracking-wider text-muted">Memo</label>
                        <input type="text" value={p.memo} onChange={(e) => p.setMemo(e.target.value)} placeholder="선택 사항"
                            className="w-full border-b border-dotted border-border bg-transparent px-0 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t-2 border-dashed border-border pt-4">
                        <button onClick={p.onClose} className="rounded border border-border px-4 py-2 text-[13px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                        <button onClick={p.onSubmit} disabled={p.creating || supply <= 0}
                            className="rounded bg-primary px-5 py-2 text-[13px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {p.creating ? "요청 중..." : "충전 요청"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
