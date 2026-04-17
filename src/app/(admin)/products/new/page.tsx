"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ProductForm } from "@/components/products/ProductForm";
import type { FieldItem } from "@/components/products/FieldBuilder";

type ProductField = {
    fieldKey: string; fieldType: string; label: string;
    placeholder: string | null; helpText: string | null; isRequired: number;
    defaultValue: string | null; optionsJson: string | null;
    validationJson: string | null; conditionJson: string | null; sortOrder: number;
};

type CloneProduct = {
    productType: string;
    subTypeCode: string | null;
    title: string;
    description: string | null;
    baseCost: number;
    minPrice: number;
    minQuantity: number;
    maxQuantity: number;
    minDays: number;
    quantityMode: "daily" | "total";
    minDailyQuantity: number;
    fieldRenderMode: "inline" | "step";
    defaultFulfillment: number;
    dailyCutoffHour: number | null;
    processWeekends: number;
    processHolidays: number;
    processingLagDays: number;
    fields?: ProductField[];
};

export default function NewProductPage() {
    return (
        <Suspense fallback={
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        }>
            <NewProductContent />
        </Suspense>
    );
}

function NewProductContent() {
    const searchParams = useSearchParams();
    const cloneId = searchParams.get("clone");
    const [cloneData, setCloneData] = useState<CloneProduct | null>(null);
    const [cloneFields, setCloneFields] = useState<FieldItem[]>([]);
    const [loading, setLoading] = useState(!!cloneId);
    const [tab, setTab] = useState<"info" | "fields">("info");

    useEffect(() => {
        if (!cloneId) return;
        fetch(`/api/v1/hq/products/${cloneId}`)
            .then((r) => r.json() as Promise<{ data?: CloneProduct }>)
            .then((json) => {
                if (json.data) {
                    setCloneData({ ...json.data, title: `${json.data.title} (복사본)` });
                    setCloneFields(
                        (json.data.fields ?? []).map((f) => ({
                            fieldKey: f.fieldKey, fieldType: f.fieldType, label: f.label,
                            placeholder: f.placeholder ?? "", helpText: f.helpText ?? "",
                            isRequired: f.isRequired, defaultValue: f.defaultValue ?? "",
                            optionsJson: f.optionsJson ?? "", validationJson: f.validationJson ?? "",
                            conditionJson: f.conditionJson ?? "",
                            sortOrder: f.sortOrder,
                        })),
                    );
                }
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [cloneId]);

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">상품 정보 로딩 중...</p>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <div className="mb-2 flex items-center gap-2 text-[14px] text-muted">
                    <Link href="/products" className="hover:text-foreground">상품 관리</Link>
                    <span>/</span>
                    <span className="text-foreground">{cloneId ? "상품 복제" : "새 상품 등록"}</span>
                </div>
                <h1 className="text-2xl text-heading">{cloneId ? "상품 복제" : "새 상품 등록"}</h1>
            </div>
            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {([
                    ["info", "상품 정보"],
                    ["fields", "주문 입력 필드"],
                ] as const).map(([key, label]) => (
                    <button key={key} onClick={() => setTab(key)}
                        className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
                            tab === key ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-heading"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>
            <div>
                <ProductForm
                    mode="create"
                    activeSection={tab === "fields" ? "fields" : "basic"}
                    initialData={cloneData ? { ...cloneData, subTypeCode: cloneData.subTypeCode ?? "", description: cloneData.description ?? "" } : undefined}
                    initialFields={cloneFields}
                />
            </div>
        </div>
    );
}
