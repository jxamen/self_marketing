"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { type OrderFormViewProps, FormFields, OrderSummary, OrderNoticeCard } from "./order-form-shared";

export function OrderFormStacked(p: OrderFormViewProps) {
    return (
        <div className="space-y-5">
            {p.product.description && (
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-foreground-secondary">{p.product.description}</p>
                </div>
            )}
            <OrderNoticeCard items={p.noticeItems} />
            <div className="rounded-xl border border-border bg-background p-5">
                <h2 className="mb-4 text-[15px] font-semibold text-heading">주문 정보 입력</h2>
                <FormFields
                    product={p.product}
                    renderField={p.renderField}
                    fieldValues={p.fieldValues}
                    setFieldValues={p.setFieldValues}
                    durationDays={p.durationDays}
                    hasAutoQty={p.hasAutoQty}
                    quantity={p.quantity}
                />
            </div>
            <div className="rounded-xl border border-border bg-background p-5">
                <h2 className="mb-4 text-[15px] font-semibold text-heading">주문 요약</h2>
                <OrderSummary p={p} />
                {p.remainingBalance < 0 && (
                    <Link href="/wallet" className="mt-2 block text-center text-[13px] text-primary hover:underline">충전하기</Link>
                )}
            </div>
        </div>
    );
}
