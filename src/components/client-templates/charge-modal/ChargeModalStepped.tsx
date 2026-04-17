"use client";

import { useState } from "react";
import { CloseButton, CopyBtn, computeAmounts, formatWon, type ChargeModalProps } from "./charge-modal-shared";

export function ChargeModalStepped(p: ChargeModalProps) {
    const [step, setStep] = useState<1 | 2>(1);
    if (!p.open) return null;
    const { supply, vat, total } = computeAmounts(p.amount);
    const accountLine = p.distributor?.bankAccount
        ? `${p.distributor.bankName ?? ""} ${p.distributor.bankAccount} ${p.distributor.bankHolder ?? ""}`.trim()
        : "";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={p.onClose} />
            <div className="relative z-10 w-[calc(100%-1rem)] max-w-md rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <h2 className="text-lg font-medium text-heading">충전 요청</h2>
                    <CloseButton onClose={p.onClose} />
                </div>

                <div className="flex items-center gap-2 border-b border-border bg-background-secondary px-6 py-3 text-[13px]">
                    <StepDot n={1} label="금액 입력" active={step === 1} done={step === 2} />
                    <div className="h-px flex-1 bg-border" />
                    <StepDot n={2} label="입금 확인" active={step === 2} done={false} />
                </div>

                <div className="p-6">
                    {p.error && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{p.error}</div>}

                    {step === 1 && (
                        <>
                            <div className="mb-4">
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">공급가액 (원) *</label>
                                <input type="number" value={p.amount} onChange={(e) => p.setAmount(e.target.value)}
                                    placeholder="VAT 제외 금액"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                                {supply > 0 && (
                                    <div className="mt-3 rounded-lg bg-background-secondary p-3 text-[14px]">
                                        <div className="flex justify-between"><span className="text-muted">부가세 (10%)</span><span className="tabular-nums text-foreground">{formatWon(vat)}</span></div>
                                        <div className="mt-2 flex justify-between border-t border-border pt-2">
                                            <span className="font-medium text-heading">총 입금 금액</span>
                                            <span className="tabular-nums text-lg font-semibold text-primary">{formatWon(total)}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="mb-4">
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">메모</label>
                                <input type="text" value={p.memo} onChange={(e) => p.setMemo(e.target.value)} placeholder="선택 사항"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                            <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                                <button onClick={p.onClose} className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                                <button onClick={() => setStep(2)} disabled={supply <= 0}
                                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    다음 →
                                </button>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                                <p className="text-[13px] text-muted">총 입금 금액</p>
                                <div className="mt-1 flex items-center justify-center gap-2">
                                    <span className="tabular-nums text-2xl font-bold text-primary">{formatWon(total)}</span>
                                    <CopyBtn onClick={() => p.onCopy(String(total), "amount")} copied={p.copied === "amount"} />
                                </div>
                            </div>
                            <div className="mb-4 rounded-lg border border-border bg-background-secondary p-4">
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-[13px] font-medium text-muted">아래 계좌로 입금해 주세요</span>
                                    {p.distributor?.bankAccount && <CopyBtn onClick={() => p.onCopy(accountLine, "account")} copied={p.copied === "account"} label="계좌 복사" />}
                                </div>
                                {p.distributor?.bankAccount ? (
                                    <div className="space-y-1 text-[14px] text-foreground">
                                        <div className="flex justify-between"><span className="text-muted">은행</span><span>{p.distributor.bankName || "-"}</span></div>
                                        <div className="flex justify-between"><span className="text-muted">계좌번호</span><span className="tabular-nums font-semibold">{p.distributor.bankAccount}</span></div>
                                        <div className="flex justify-between"><span className="text-muted">예금주</span><span>{p.distributor.bankHolder || "-"}</span></div>
                                    </div>
                                ) : <p className="text-[13px] text-muted">총판에 등록된 계좌가 없습니다.</p>}
                            </div>
                            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                                <button onClick={() => setStep(1)} className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">← 이전</button>
                                <button onClick={p.onSubmit} disabled={p.creating || supply <= 0}
                                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {p.creating ? "요청 중..." : "충전 요청 완료"}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function StepDot({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
    return (
        <div className="flex items-center gap-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
                active ? "bg-primary text-primary-foreground" : done ? "bg-success text-white" : "bg-border text-muted"
            }`}>{done ? "✓" : n}</span>
            <span className={active ? "font-medium text-heading" : "text-muted"}>{label}</span>
        </div>
    );
}
