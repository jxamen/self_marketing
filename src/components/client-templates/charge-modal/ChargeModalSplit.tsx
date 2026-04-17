"use client";

import { CloseButton, CopyBtn, computeAmounts, formatWon, type ChargeModalProps } from "./charge-modal-shared";

export function ChargeModalSplit(p: ChargeModalProps) {
    if (!p.open) return null;
    const { supply, vat, total } = computeAmounts(p.amount);
    const accountLine = p.distributor?.bankAccount
        ? `${p.distributor.bankName ?? ""} ${p.distributor.bankAccount} ${p.distributor.bankHolder ?? ""}`.trim()
        : "";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={p.onClose} />
            <div className="relative z-10 w-[calc(100%-1rem)] max-w-3xl overflow-hidden rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <h2 className="text-lg font-medium text-heading">충전 요청</h2>
                    <CloseButton onClose={p.onClose} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2">
                    {/* 왼쪽 — 입력 */}
                    <div className="p-6">
                        {p.error && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{p.error}</div>}
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">공급가액 (원) *</label>
                            <input type="number" value={p.amount} onChange={(e) => p.setAmount(e.target.value)}
                                placeholder="VAT 제외 금액"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">메모</label>
                            <input type="text" value={p.memo} onChange={(e) => p.setMemo(e.target.value)} placeholder="선택 사항"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                            <button onClick={p.onClose} className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                            <button onClick={p.onSubmit} disabled={p.creating || supply <= 0}
                                className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {p.creating ? "요청 중..." : "충전 요청"}
                            </button>
                        </div>
                    </div>
                    {/* 오른쪽 — 계좌 + 합계 */}
                    <div className="border-t border-border bg-background-secondary p-6 md:border-l md:border-t-0">
                        <h3 className="mb-3 text-[14px] font-semibold text-heading">입금 안내</h3>
                        <div className="mb-4 rounded-lg border border-border bg-background p-4">
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-[13px] font-medium text-muted">입금 계좌</span>
                                {p.distributor?.bankAccount && <CopyBtn onClick={() => p.onCopy(accountLine, "account")} copied={p.copied === "account"} label="계좌 복사" />}
                            </div>
                            {p.distributor?.bankAccount ? (
                                <>
                                    <p className="text-[14px] font-medium text-heading">{p.distributor.bankName}</p>
                                    <p className="mt-1 tabular-nums text-[16px] font-semibold text-primary">{p.distributor.bankAccount}</p>
                                    <p className="mt-1 text-[13px] text-muted">예금주: {p.distributor.bankHolder || "-"}</p>
                                </>
                            ) : <p className="text-[13px] text-muted">총판에 등록된 계좌가 없습니다.</p>}
                        </div>
                        <div className="rounded-lg border border-border bg-background p-4 text-[14px]">
                            <div className="flex justify-between"><span className="text-muted">공급가액</span><span className="tabular-nums text-foreground">{formatWon(supply)}</span></div>
                            <div className="mt-1 flex justify-between"><span className="text-muted">부가세 (10%)</span><span className="tabular-nums text-foreground">{formatWon(vat)}</span></div>
                            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                                <span className="font-semibold text-heading">총 입금 금액</span>
                                <div className="flex items-center gap-2">
                                    <span className="tabular-nums text-xl font-bold text-primary">{formatWon(total)}</span>
                                    <CopyBtn onClick={() => p.onCopy(String(total), "amount")} copied={p.copied === "amount"} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
