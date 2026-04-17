"use client";

import { useState } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { type OrderFormViewProps, FormFields, OrderSummary, OrderNoticeCard } from "./order-form-shared";

const STEPS = ["주문 정보", "확인 및 결제"];

export function OrderFormWizard(p: OrderFormViewProps) {
    const [step, setStep] = useState(0);
    return (
        <div className="space-y-5">
            {/* Stepper */}
            <div className="flex items-center gap-3">
                {STEPS.map((label, i) => (
                    <div key={label} className="flex flex-1 items-center gap-3">
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${i <= step ? "bg-primary text-primary-foreground" : "bg-background-secondary text-muted"}`}>{i + 1}</div>
                        <span className={`text-[14px] font-medium ${i <= step ? "text-heading" : "text-muted"}`}>{label}</span>
                        {i < STEPS.length - 1 && <div className={`h-0.5 flex-1 ${i < step ? "bg-primary" : "bg-border"}`} />}
                    </div>
                ))}
            </div>

            {step === 0 ? (
                <div className="rounded-xl border border-border bg-background p-5">
                    {p.product.description && <p className="mb-4 text-[14px] text-foreground-secondary">{p.product.description}</p>}
                    <div className="mb-4"><OrderNoticeCard items={p.noticeItems} /></div>
                    <FormFields
                        product={p.product}
                        renderField={p.renderField}
                        fieldValues={p.fieldValues}
                        setFieldValues={p.setFieldValues}
                        durationDays={p.durationDays}
                        hasAutoQty={p.hasAutoQty}
                        quantity={p.quantity}
                    />
                    <div className="mt-5 flex justify-end">
                        <button onClick={() => setStep(1)} className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">다음</button>
                    </div>
                </div>
            ) : (
                <div className="rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-4 text-[15px] font-semibold text-heading">주문 요약</h2>
                    <OrderSummary p={p} />
                    {p.remainingBalance < 0 && (
                        <Link href="/wallet" className="mt-2 block text-center text-[13px] text-primary hover:underline">충전하기</Link>
                    )}
                    <div className="mt-4 flex justify-between">
                        <button onClick={() => setStep(0)} className="rounded-lg border border-border px-4 py-2 text-[13px] text-foreground hover:bg-background-secondary">이전</button>
                    </div>
                </div>
            )}
        </div>
    );
}
