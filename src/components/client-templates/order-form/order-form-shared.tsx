"use client";

import type { ReactNode } from "react";

export type OrderFormField = {
    fieldKey: string;
    fieldType: string;
    label: string;
    placeholder: string | null;
    helpText: string | null;
    isRequired: number;
    defaultValue: string | null;
    optionsJson: string | null;
    validationJson: string | null;
    conditionJson: string | null;
    groupId?: number | null;
};

export type OrderFormGroup = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    isSystem: number;
    sortOrder: number;
};

export type OrderFormProduct = {
    id: number;
    title: string;
    description: string | null;
    productType: string;
    productTypeName: string | null;
    salePrice: number;
    minQuantity: number;
    maxQuantity: number;
    minDays: number;
    quantityMode: "daily" | "total";
    minDailyQuantity: number;
    fieldRenderMode?: "inline" | "step";
    dailyCutoffHour: number | null;
    processWeekends: number;
    processHolidays: number;
    processingLagDays: number;
    fields: OrderFormField[];
    groups?: OrderFormGroup[];
};

export type OrderFormViewProps = {
    product: OrderFormProduct;
    balance: number;
    fieldValues: Record<string, string>;
    setFieldValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
    durationDays: number;
    dailyQty: number;
    hasAutoQty: boolean;
    quantity: number;
    totalPrice: number;
    remainingBalance: number;
    canOrder: boolean;
    submitting: boolean;
    errorMsg: string;
    onSubmit: () => void;
    renderField: (f: OrderFormField) => ReactNode;
    noticeItems: string[];
};

/** 주문 조건/스케줄 안내 카드 — 각 variant 의 상품 설명 아래에 렌더 */
export function OrderNoticeCard({ items }: { items: string[] }) {
    if (items.length === 0) return null;
    return (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
            <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-primary">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <circle cx="10" cy="10" r="7.5" /><path d="M10 6V10.5" /><circle cx="10" cy="13.5" r="0.5" fill="currentColor" />
                </svg>
                주문 안내
            </div>
            <ul className="space-y-1 text-[13px] leading-relaxed text-primary">
                {items.map((item, i) => <li key={i}>• {item}</li>)}
            </ul>
        </div>
    );
}

/**
 * 수량 직접 입력 박스 — daily 모드의 (daily_qty 필드 없는 경우) + total 모드 공용.
 * 리워드의 일수량 입력처럼 심플한 한 줄.
 */
export function ManualQuantityInput({ product, fieldValues, setFieldValues }: {
    product: OrderFormProduct;
    fieldValues: Record<string, string>;
    setFieldValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
}) {
    const isTotal = product.quantityMode === "total";
    const unit = isTotal ? "명" : "건";
    const value = fieldValues["__manual_qty"] ?? String(product.minQuantity);
    return (
        <div>
            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                {isTotal ? "모집 인원" : "수량"} <span className="text-error">*</span>
            </label>
            <input type="number" value={value}
                onChange={(e) => {
                    const v = e.target.value;
                    setFieldValues((prev) => ({ ...prev, __manual_qty: v === "" ? "" : String(Math.max(0, Number(v))) }));
                }}
                onKeyDown={(e) => { if (e.key === "-" || e.key === "e" || e.key === "E") e.preventDefault(); }}
                min={product.minQuantity} max={product.maxQuantity}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
            <p className="mt-1 text-[12px] text-muted">
                {product.minQuantity.toLocaleString()} ~ {product.maxQuantity.toLocaleString()}{unit}
            </p>
        </div>
    );
}

/**
 * 시스템 그룹 코드. schedule_quantity는 자동으로 일정/수량 입력을 렌더한다.
 */
export const SCHEDULE_QUANTITY_CODE = "schedule_quantity";

export type RenderGroup = {
    code: string;
    name: string;
    isSystem: boolean;
    isScheduleQuantity: boolean;
    fields: OrderFormField[];
    dateFields: OrderFormField[];
    qtyField: OrderFormField | undefined;
    otherFields: OrderFormField[];
};

/**
 * DB 그룹 기반으로 필드를 분류한다.
 * - groups가 없으면 레거시 모드: basic + schedule_quantity 가상 그룹으로 분리
 * - schedule_quantity 그룹은 dateFields/qtyField를 시스템 렌더로 분리
 */
export function buildRenderGroups(product: OrderFormProduct): RenderGroup[] {
    const dateKeys = ["start_date", "end_date"];
    const qtyKey = "daily_qty";
    const useDailyQty = product.quantityMode !== "total";

    const fieldsByGroupId = new Map<number | null, OrderFormField[]>();
    for (const f of product.fields) {
        const k = f.groupId ?? null;
        if (!fieldsByGroupId.has(k)) fieldsByGroupId.set(k, []);
        fieldsByGroupId.get(k)!.push(f);
    }

    // 그룹이 없으면 레거시 가상 그룹 생성
    const groups = product.groups && product.groups.length > 0
        ? [...product.groups].sort((a, b) => a.sortOrder - b.sortOrder)
        : [
            { id: -1, code: "basic",              name: "기본 정보",  description: null, isSystem: 0, sortOrder: 0 },
            { id: -2, code: SCHEDULE_QUANTITY_CODE, name: "일정 · 수량", description: null, isSystem: 1, sortOrder: 1 },
        ] as OrderFormGroup[];

    return groups.map((g) => {
        const groupFields = fieldsByGroupId.get(g.id) ?? [];
        const isSchedule = g.code === SCHEDULE_QUANTITY_CODE;
        if (isSchedule) {
            return {
                code: g.code,
                name: g.name,
                isSystem: g.isSystem === 1,
                isScheduleQuantity: true,
                fields: groupFields,
                dateFields: groupFields.filter((f) => dateKeys.includes(f.fieldKey)),
                qtyField: useDailyQty ? groupFields.find((f) => f.fieldKey === qtyKey) : undefined,
                otherFields: groupFields.filter((f) => !dateKeys.includes(f.fieldKey) && f.fieldKey !== qtyKey),
            };
        }
        return {
            code: g.code,
            name: g.name,
            isSystem: g.isSystem === 1,
            isScheduleQuantity: false,
            fields: groupFields,
            dateFields: [],
            qtyField: undefined,
            otherFields: groupFields,
        };
    });
}

/** @deprecated buildRenderGroups 사용 권장. 기존 variant 호환용. */
export function groupFields(product: OrderFormProduct) {
    const topKeys = ["keyword", "place_url", "shop_url", "type", "channel"];
    const dateKeys = ["start_date", "end_date"];
    const qtyKey = "daily_qty";
    const useDailyQty = product.quantityMode !== "total";
    return {
        topFields: product.fields.filter((f) => topKeys.includes(f.fieldKey)),
        dateFields: product.fields.filter((f) => dateKeys.includes(f.fieldKey)),
        qtyField: useDailyQty ? product.fields.find((f) => f.fieldKey === qtyKey) : undefined,
        otherFields: product.fields.filter((f) => !topKeys.includes(f.fieldKey) && !dateKeys.includes(f.fieldKey) && f.fieldKey !== qtyKey),
    };
}

export function FormFields(args: {
    product: OrderFormProduct;
    renderField: (f: OrderFormField) => ReactNode;
    fieldValues: Record<string, string>;
    setFieldValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
    durationDays: number;
    hasAutoQty: boolean;
    quantity: number;
}) {
    const renderGroups = buildRenderGroups(args.product);
    return (
        <div className="space-y-6">
            {renderGroups.map((g) => {
                // 빈 일반 그룹은 숨김 (시스템 그룹은 시스템 콘텐츠가 있을 수 있어 유지)
                if (!g.isScheduleQuantity && g.fields.length === 0) return null;
                return (
                    <RenderedGroup key={g.code} group={g} {...args} showHeader={renderGroups.length > 1} />
                );
            })}
        </div>
    );
}

function FieldRow({ f, renderField }: { f: OrderFormField; renderField: (f: OrderFormField) => ReactNode }) {
    return (
        <div>
            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                {f.label}{f.isRequired === 1 && <span className="ml-0.5 text-error">*</span>}
            </label>
            {renderField(f)}
            {f.helpText && <p className="mt-1 text-[12px] text-muted">{f.helpText}</p>}
        </div>
    );
}

export function RenderedGroup({ group, product, renderField, fieldValues, setFieldValues, durationDays, hasAutoQty, quantity, showHeader = true }: {
    group: RenderGroup;
    product: OrderFormProduct;
    renderField: (f: OrderFormField) => ReactNode;
    fieldValues: Record<string, string>;
    setFieldValues: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
    durationDays: number;
    hasAutoQty: boolean;
    quantity: number;
    showHeader?: boolean;
}) {
    const { qtyField, dateFields, otherFields } = group;
    return (
        <div>
            {showHeader && (
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-muted">{group.name}</h3>
            )}
            <div className="space-y-4">
                {group.isScheduleQuantity ? (
                    <>
                        {!qtyField && (
                            <ManualQuantityInput product={product} fieldValues={fieldValues} setFieldValues={setFieldValues} />
                        )}
                        {dateFields.length > 0 && (
                            <div className="grid grid-cols-2 gap-4">
                                {dateFields.map((f) => <FieldRow key={f.fieldKey} f={f} renderField={renderField} />)}
                            </div>
                        )}
                        {qtyField && (
                            <div>
                                <div className="grid grid-cols-3 gap-4">
                                    <FieldRow f={qtyField} renderField={renderField} />
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">기간</label>
                                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] tabular-nums text-foreground-secondary">
                                            {durationDays > 0 ? `${durationDays}일` : "-"}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">총수량</label>
                                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] tabular-nums font-medium text-heading">
                                            {hasAutoQty ? quantity.toLocaleString() : "-"}
                                        </div>
                                    </div>
                                </div>
                                <p className="mt-1 text-[12px] text-muted">
                                    총수량 {product.minQuantity.toLocaleString()} ~ {product.maxQuantity.toLocaleString()}건
                                    {product.minDailyQuantity > 0 && ` · 일 최소 ${product.minDailyQuantity.toLocaleString()}건`}
                                </p>
                            </div>
                        )}
                        {/* 시스템 그룹에 사용자 정의 필드가 추가되어 있으면 함께 렌더 */}
                        {otherFields.map((f) => <FieldRow key={f.fieldKey} f={f} renderField={renderField} />)}
                    </>
                ) : (
                    group.fields.map((f) => <FieldRow key={f.fieldKey} f={f} renderField={renderField} />)
                )}
            </div>
        </div>
    );
}

export function OrderSummary({ p }: { p: OrderFormViewProps }) {
    return (
        <>
            <dl className="space-y-2 text-[14px]">
                <div className="flex justify-between">
                    <dt className="text-foreground-secondary">단가</dt>
                    <dd className="tabular-nums text-foreground">{p.product.salePrice.toLocaleString()}원</dd>
                </div>
                {p.hasAutoQty && (
                    <div className="flex justify-between">
                        <dt className="text-foreground-secondary">일수량 × 기간</dt>
                        <dd className="tabular-nums text-foreground">{p.dailyQty.toLocaleString()} × {p.durationDays}일</dd>
                    </div>
                )}
                <div className="flex justify-between">
                    <dt className="text-foreground-secondary">{p.product.quantityMode === "total" ? "모집 인원" : "총수량"}</dt>
                    <dd className="tabular-nums text-foreground">{p.quantity > 0 ? `${p.quantity.toLocaleString()}${p.product.quantityMode === "total" ? "명" : "건"}` : "-"}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                    <dt className="font-medium text-heading">총 금액</dt>
                    <dd className="tabular-nums text-lg font-semibold text-heading">{p.totalPrice.toLocaleString()}원</dd>
                </div>
            </dl>

            <div className="mt-4 rounded-lg bg-background-secondary p-3">
                <div className="flex justify-between text-[14px]">
                    <span className="text-foreground-secondary">보유 포인트</span>
                    <span className="tabular-nums font-medium text-foreground">{p.balance.toLocaleString()}P</span>
                </div>
                <div className="mt-1 flex justify-between text-[14px]">
                    <span className="text-foreground-secondary">주문 후 잔액</span>
                    <span className={`tabular-nums font-medium ${p.remainingBalance >= 0 ? "text-foreground" : "text-error"}`}>
                        {p.quantity > 0 ? `${p.remainingBalance.toLocaleString()}P` : "-"}
                    </span>
                </div>
            </div>

            {p.errorMsg && <div className="mt-4 rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{p.errorMsg}</div>}

            <button onClick={p.onSubmit} disabled={!p.canOrder || p.submitting}
                className="mt-4 w-full rounded-lg bg-primary py-3 text-[15px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                {p.submitting ? "주문 중..." : p.remainingBalance < 0 ? "포인트 부족" : "주문하기"}
            </button>
        </>
    );
}
