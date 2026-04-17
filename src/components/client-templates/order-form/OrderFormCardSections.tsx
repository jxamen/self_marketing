"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { type OrderFormViewProps, buildRenderGroups, OrderSummary, OrderNoticeCard, ManualQuantityInput } from "./order-form-shared";

export function OrderFormCardSections(p: OrderFormViewProps) {
    const renderGroups = buildRenderGroups(p.product);

    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                {p.product.description && (
                    <Card title="상품 설명">
                        <p className="text-[14px] text-foreground-secondary">{p.product.description}</p>
                    </Card>
                )}
                <OrderNoticeCard items={p.noticeItems} />
                {renderGroups.map((g) => {
                    if (!g.isScheduleQuantity && g.fields.length === 0) return null;
                    return (
                        <Card key={g.code} title={g.name}>
                            <div className="space-y-4">
                                {g.isScheduleQuantity ? (
                                    <>
                                        {!g.qtyField && (
                                            <ManualQuantityInput product={p.product} fieldValues={p.fieldValues} setFieldValues={p.setFieldValues} />
                                        )}
                                        {g.dateFields.length > 0 && (
                                            <div className="grid grid-cols-2 gap-3">
                                                {g.dateFields.map((f) => (
                                                    <FieldRow key={f.fieldKey} f={f}>{p.renderField(f)}</FieldRow>
                                                ))}
                                            </div>
                                        )}
                                        {g.qtyField && (
                                            <div className="grid grid-cols-3 gap-3">
                                                <FieldRow f={g.qtyField}>{p.renderField(g.qtyField)}</FieldRow>
                                                <Display label="기간" value={p.durationDays > 0 ? `${p.durationDays}일` : "-"} />
                                                <Display label="총수량" value={p.hasAutoQty ? p.quantity.toLocaleString() : "-"} />
                                            </div>
                                        )}
                                        {g.otherFields.map((f) => (
                                            <FieldRow key={f.fieldKey} f={f}>{p.renderField(f)}</FieldRow>
                                        ))}
                                    </>
                                ) : (
                                    g.fields.map((f) => (
                                        <FieldRow key={f.fieldKey} f={f}>{p.renderField(f)}</FieldRow>
                                    ))
                                )}
                            </div>
                        </Card>
                    );
                })}
            </div>
            <div className="lg:col-span-1">
                <div className="sticky top-20">
                    <Card title="주문 요약">
                        <OrderSummary p={p} />
                        {p.remainingBalance < 0 && (
                            <Link href="/wallet" className="mt-2 block text-center text-[13px] text-primary hover:underline">충전하기</Link>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <h2 className="border-b border-border px-5 py-3 text-[14px] font-semibold text-heading">{title}</h2>
            <div className="p-5">{children}</div>
        </div>
    );
}

function FieldRow({ f, children }: { f: { label: string; isRequired: number; helpText: string | null }; children: React.ReactNode }) {
    return (
        <div>
            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                {f.label}{f.isRequired === 1 && <span className="ml-0.5 text-error">*</span>}
            </label>
            {children}
            {f.helpText && <p className="mt-1 text-[12px] text-muted">{f.helpText}</p>}
        </div>
    );
}

function Display({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <label className="mb-1.5 block text-[14px] font-medium text-foreground">{label}</label>
            <div className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] tabular-nums text-foreground-secondary">{value}</div>
        </div>
    );
}
