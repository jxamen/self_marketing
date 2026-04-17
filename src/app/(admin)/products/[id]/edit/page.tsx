"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { ProductForm } from "@/components/products/ProductForm";
import { MediaMappingSection } from "@/components/products/MediaMappingSection";
import type { FieldItem, GroupItem } from "@/components/products/FieldBuilder";

type Tab = "info" | "fields" | "media";

type ProductField = {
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
    groupId: number | null;
    sortOrder: number;
};

type ProductGroup = {
    id: number;
    code: string;
    name: string;
    isSystem: number;
    sortOrder: number;
};

type Product = {
    id: number;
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
    defaultFulfillment: number;
    dailyCutoffHour: number | null;
    processWeekends: number;
    processHolidays: number;
    processingLagDays: number;
    fieldRenderMode: "inline" | "step";
    isActive: number;
    fields?: ProductField[];
    groups?: ProductGroup[];
};

export default function EditProductPage() {
    const { id } = useParams<{ id: string }>();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [tab, setTab] = useState<Tab>("info");

    useEffect(() => {
        apiFetch(`/api/v1/hq/products/${id}`)
            .then((r) => r.json() as Promise<{ data?: Product }>)
            .then((json) => {
                if (json.data) setProduct(json.data);
                else setErrorMsg("상품을 찾을 수 없습니다");
            })
            .catch(() => setErrorMsg("상품 정보를 불러올 수 없습니다"))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    if (errorMsg || !product) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <div className="text-center">
                    <p className="text-[14px] text-error">{errorMsg || "상품을 찾을 수 없습니다"}</p>
                    <Link href="/products" className="mt-3 inline-block text-[14px] text-primary hover:text-primary-hover">목록으로 돌아가기</Link>
                </div>
            </div>
        );
    }

    const groups = product.groups ?? [];
    const groupIdToCode = new Map(groups.map((g) => [g.id, g.code]));

    const initialFields: FieldItem[] = (product.fields ?? []).map((f) => ({
        fieldKey: f.fieldKey, fieldType: f.fieldType, label: f.label,
        placeholder: f.placeholder ?? "", helpText: f.helpText ?? "",
        isRequired: f.isRequired, defaultValue: f.defaultValue ?? "",
        optionsJson: f.optionsJson ?? "", validationJson: f.validationJson ?? "",
        conditionJson: f.conditionJson ?? "",
        groupCode: f.groupId ? (groupIdToCode.get(f.groupId) ?? "basic") : "basic",
        sortOrder: f.sortOrder,
    }));

    const initialGroups: GroupItem[] = groups.map((g) => ({
        id: g.id, code: g.code, name: g.name, isSystem: g.isSystem, sortOrder: g.sortOrder,
    }));

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <div className="mb-2 flex items-center gap-2 text-[14px] text-muted">
                    <Link href="/products" className="hover:text-foreground">상품 관리</Link>
                    <span>/</span>
                    <span className="text-foreground">{product.title}</span>
                </div>
                <h1 className="text-2xl text-heading">상품 수정</h1>
            </div>

            {/* 탭 */}
            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {([
                    ["info", "상품 정보"],
                    ["fields", "주문 입력 필드"],
                    ["media", "노출 매체"],
                ] as const).map(([key, label]) => (
                    <button key={key} onClick={() => setTab(key)}
                        className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
                            tab === key ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-heading"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>

            {(tab === "info" || tab === "fields") && (
                <ProductForm
                    mode="edit"
                    activeSection={tab === "fields" ? "fields" : "basic"}
                    initialData={{
                        ...product,
                        subTypeCode: product.subTypeCode ?? "",
                        description: product.description ?? "",
                    }}
                    initialFields={initialFields}
                    initialGroups={initialGroups}
                />
            )}
            {tab === "media" && <MediaMappingSection productId={product.id} />}
        </div>
    );
}
