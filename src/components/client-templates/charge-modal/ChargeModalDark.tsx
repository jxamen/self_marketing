"use client";

import { computeAmounts, formatWon, type ChargeModalProps } from "./charge-modal-shared";

export function ChargeModalDark(p: ChargeModalProps) {
    if (!p.open) return null;
    const { supply, vat, total } = computeAmounts(p.amount);
    const accountLine = p.distributor?.bankAccount
        ? `${p.distributor.bankName ?? ""} ${p.distributor.bankAccount} ${p.distributor.bankHolder ?? ""}`.trim()
        : "";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/70" onClick={p.onClose} />
            <div className="relative z-10 w-[calc(100%-1rem)] max-w-md overflow-hidden rounded-2xl bg-[#0b0d17] text-white shadow-2xl ring-1 ring-white/10">
                <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                    <div>
                        <p className="text-[11px] uppercase tracking-widest text-white/50">Charge</p>
                        <h2 className="text-lg font-semibold">충전 요청</h2>
                    </div>
                    <button onClick={p.onClose} className="rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white" aria-label="닫기">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="p-6">
                    {p.error && <div className="mb-4 rounded-lg bg-red-500/20 px-4 py-3 text-[13px] text-red-300">{p.error}</div>}

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[13px] font-medium text-white/70">공급가액 (원)</label>
                        <input type="number" value={p.amount} onChange={(e) => p.setAmount(e.target.value)}
                            placeholder="VAT 제외"
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-[14px] text-white outline-none placeholder:text-white/30 focus:border-primary" />
                    </div>

                    {supply > 0 && (
                        <div className="mb-4 rounded-xl bg-gradient-to-br from-primary/25 via-primary/10 to-transparent p-4 ring-1 ring-primary/30">
                            <div className="flex justify-between text-[13px] text-white/60">
                                <span>공급가액</span><span className="tabular-nums text-white">{formatWon(supply)}</span>
                            </div>
                            <div className="mt-1 flex justify-between text-[13px] text-white/60">
                                <span>부가세 (10%)</span><span className="tabular-nums text-white">{formatWon(vat)}</span>
                            </div>
                            <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2">
                                <span className="text-[13px] font-medium text-white/80">총 입금</span>
                                <div className="flex items-center gap-2">
                                    <span className="tabular-nums text-xl font-bold text-white">{formatWon(total)}</span>
                                    <button type="button" onClick={() => p.onCopy(String(total), "amount")}
                                        className="rounded-md border border-white/20 px-2 py-1 text-[11px] text-white/70 hover:bg-white/10 hover:text-white">
                                        {p.copied === "amount" ? "복사됨" : "복사"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="mb-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-[13px] font-medium text-white/70">입금 계좌</span>
                            {p.distributor?.bankAccount && (
                                <button type="button" onClick={() => p.onCopy(accountLine, "account")}
                                    className="rounded-md border border-white/20 px-2 py-1 text-[11px] text-white/70 hover:bg-white/10 hover:text-white">
                                    {p.copied === "account" ? "복사됨" : "계좌 복사"}
                                </button>
                            )}
                        </div>
                        {p.distributor?.bankAccount ? (
                            <div className="space-y-1 text-[13px]">
                                <div className="flex justify-between"><span className="text-white/50">은행</span><span className="text-white">{p.distributor.bankName || "-"}</span></div>
                                <div className="flex justify-between"><span className="text-white/50">계좌번호</span><span className="tabular-nums font-semibold text-white">{p.distributor.bankAccount}</span></div>
                                <div className="flex justify-between"><span className="text-white/50">예금주</span><span className="text-white">{p.distributor.bankHolder || "-"}</span></div>
                            </div>
                        ) : <p className="text-[13px] text-white/50">총판에 등록된 계좌가 없습니다.</p>}
                    </div>

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[13px] font-medium text-white/70">메모</label>
                        <input type="text" value={p.memo} onChange={(e) => p.setMemo(e.target.value)} placeholder="선택 사항"
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-[14px] text-white outline-none placeholder:text-white/30 focus:border-primary" />
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                        <button onClick={p.onClose} className="rounded-lg border border-white/20 px-4 py-2.5 text-[13px] font-medium text-white/80 hover:bg-white/10">취소</button>
                        <button onClick={p.onSubmit} disabled={p.creating || supply <= 0}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {p.creating ? "요청 중..." : "충전 요청"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
