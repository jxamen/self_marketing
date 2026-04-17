"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { type OrderFormViewProps, FormFields, OrderNoticeCard } from "./order-form-shared";

export function OrderFormCompact(p: OrderFormViewProps) {
    return (
        <div className="space-y-3">
            <OrderNoticeCard items={p.noticeItems} />
            <div className="rounded-xl border border-border bg-background p-4">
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
            <div className="rounded-xl border border-border bg-background-secondary p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="text-foreground-secondary">단가 · 수량</span>
                    <span className="tabular-nums font-medium text-foreground">{p.product.salePrice.toLocaleString()}원 × {p.quantity > 0 ? p.quantity.toLocaleString() : "-"}건</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-[14px]">
                    <span className="font-medium text-heading">총액</span>
                    <span className="tabular-nums text-[18px] font-bold text-heading">{p.totalPrice.toLocaleString()}원</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted">잔액 {p.balance.toLocaleString()}P → 주문 후 </span>
                    <span className={`tabular-nums font-medium ${p.remainingBalance >= 0 ? "text-foreground" : "text-error"}`}>
                        {p.quantity > 0 ? `${p.remainingBalance.toLocaleString()}P` : "-"}
                    </span>
                </div>
            </div>
            {p.errorMsg && <div className="rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{p.errorMsg}</div>}
            <div className="flex items-center gap-2">
                {p.remainingBalance < 0 && (
                    <Link href="/wallet" className="rounded-lg border border-primary px-4 py-2.5 text-[13px] text-primary hover:bg-primary/5">충전</Link>
                )}
                <button onClick={p.onSubmit} disabled={!p.canOrder || p.submitting}
                    className="flex-1 rounded-lg bg-primary py-2.5 text-[14px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {p.submitting ? "주문 중..." : p.remainingBalance < 0 ? "포인트 부족" : "주문하기"}
                </button>
            </div>
        </div>
    );
}
