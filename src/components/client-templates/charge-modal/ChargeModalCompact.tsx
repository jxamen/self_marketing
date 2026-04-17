"use client";

import { CloseButton, CopyBtn, computeAmounts, formatWon, type ChargeModalProps } from "./charge-modal-shared";

export function ChargeModalCompact(p: ChargeModalProps) {
    if (!p.open) return null;
    const { supply, total } = computeAmounts(p.amount);
    const accountLine = p.distributor?.bankAccount
        ? `${p.distributor.bankName ?? ""} ${p.distributor.bankAccount} ${p.distributor.bankHolder ?? ""}`.trim()
        : "";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={p.onClose} />
            <div className="relative z-10 w-[calc(100%-1rem)] max-w-sm rounded-lg border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                    <h2 className="text-[14px] font-semibold text-heading">충전 요청</h2>
                    <CloseButton onClose={p.onClose} />
                </div>
                <div className="p-4">
                    {p.error && <div className="mb-2 rounded bg-error/10 px-2 py-1.5 text-[12px] text-error">{p.error}</div>}

                    <div className="mb-2 flex items-center gap-2">
                        <input type="number" value={p.amount} onChange={(e) => p.setAmount(e.target.value)}
                            placeholder="공급가액"
                            className="flex-1 rounded border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                        <span className="text-[12px] text-muted">원</span>
                    </div>
                    <input type="text" value={p.memo} onChange={(e) => p.setMemo(e.target.value)} placeholder="메모 (선택)"
                        className="mb-2 w-full rounded border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />

                    <div className="mb-2 rounded bg-background-secondary px-2.5 py-2 text-[12px]">
                        <div className="flex items-center justify-between">
                            <span className="text-muted">총 입금</span>
                            <div className="flex items-center gap-1.5">
                                <span className="tabular-nums font-semibold text-primary">{formatWon(total)}</span>
                                {supply > 0 && <CopyBtn onClick={() => p.onCopy(String(total), "amount")} copied={p.copied === "amount"} />}
                            </div>
                        </div>
                        {p.distributor?.bankAccount && (
                            <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5">
                                <span className="truncate text-[11px] text-foreground">{p.distributor.bankName} {p.distributor.bankAccount}</span>
                                <CopyBtn onClick={() => p.onCopy(accountLine, "account")} copied={p.copied === "account"} label="계좌" />
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button onClick={p.onClose} className="rounded border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-background-secondary">취소</button>
                        <button onClick={p.onSubmit} disabled={p.creating || supply <= 0}
                            className="rounded bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {p.creating ? "요청 중" : "요청"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
