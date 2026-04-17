"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { type OrderFormViewProps, FormFields, OrderNoticeCard } from "./order-form-shared";

export function OrderFormSummaryTop(p: OrderFormViewProps) {
    return (
        <div className="space-y-5">
            {/* 상단 요약 배너 */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-hover p-6 text-primary-foreground">
                <div className="relative z-10">
                    <p className="text-[13px] opacity-80">예상 총 금액</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums">{p.totalPrice.toLocaleString()}원</p>
                    <div className="mt-4 grid grid-cols-3 gap-4 text-[13px]">
                        <div>
                            <p className="opacity-80">단가</p>
                            <p className="mt-0.5 tabular-nums font-semibold">{p.product.salePrice.toLocaleString()}원</p>
                        </div>
                        <div>
                            <p className="opacity-80">수량</p>
                            <p className="mt-0.5 tabular-nums font-semibold">{p.quantity > 0 ? `${p.quantity.toLocaleString()}건` : "-"}</p>
                        </div>
                        <div>
                            <p className="opacity-80">주문 후 잔액</p>
                            <p className={`mt-0.5 tabular-nums font-semibold ${p.remainingBalance < 0 ? "text-white/90 underline" : ""}`}>
                                {p.quantity > 0 ? `${p.remainingBalance.toLocaleString()}P` : "-"}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10" />
            </div>

            {p.product.description && (
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-foreground-secondary">{p.product.description}</p>
                </div>
            )}

            <OrderNoticeCard items={p.noticeItems} />

            {/* 폼 */}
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

            {p.errorMsg && <div className="rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{p.errorMsg}</div>}

            {/* 하단 고정 주문 버튼 */}
            <div className="flex items-center gap-3">
                {p.remainingBalance < 0 && (
                    <Link href="/wallet" className="flex-shrink-0 rounded-lg border border-border px-4 py-3 text-[14px] text-primary hover:bg-primary/5">충전하기</Link>
                )}
                <button onClick={p.onSubmit} disabled={!p.canOrder || p.submitting}
                    className="flex-1 rounded-lg bg-primary py-3 text-[15px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {p.submitting ? "주문 중..." : p.remainingBalance < 0 ? "포인트 부족" : `${p.totalPrice.toLocaleString()}원 주문하기`}
                </button>
            </div>
        </div>
    );
}
