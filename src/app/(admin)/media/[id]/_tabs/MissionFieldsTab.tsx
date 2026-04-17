"use client";

import { useState } from "react";
import { MediaMissionFieldBuilder } from "@/components/media/MediaMissionFieldBuilder";
import type { LinkedProduct, ProductField } from "../_types";

type Props = {
    mediaId: number;
    linkedProducts: LinkedProduct[];
    selectedProductId: number | null;
    onSelectProduct: (id: number | null) => void;
    productFields: ProductField[];
};

export function MissionFieldsTab({ mediaId, linkedProducts, selectedProductId, onSelectProduct, productFields }: Props) {
    const [scope, setScope] = useState<"global" | "product">("global");

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <div className="mb-3 flex items-center gap-2">
                    <label className="text-[13px] font-medium text-foreground-secondary">적용 범위</label>
                    <div className="flex gap-1 rounded-lg border border-border bg-background-secondary p-1">
                        <button type="button" onClick={() => setScope("global")}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${scope === "global" ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}>
                            전역 기본값
                        </button>
                        <button type="button" onClick={() => setScope("product")}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${scope === "product" ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}>
                            상품별 override
                        </button>
                    </div>
                </div>
                {scope === "product" && (
                    <div className="mt-3">
                        <label className="mb-2 block text-[13px] font-medium text-foreground-secondary">상품 선택</label>
                        <select value={selectedProductId ?? ""} onChange={(e) => onSelectProduct(e.target.value ? Number(e.target.value) : null)}
                            className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">-- 상품을 선택하세요 --</option>
                            {linkedProducts.map((p) => (
                                <option key={p.productId} value={p.productId}>
                                    {p.productTitle ?? `#${p.productId}`} ({p.weight}%)
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <p className="mt-2 text-[12px] text-muted">
                    {scope === "global"
                        ? "전역 기본값을 설정하면 이 매체의 모든 미션 리스트 응답이 이 구조를 따릅니다. 상품별 override가 우선합니다."
                        : "선택한 상품에만 적용되는 미션 리스트 필드입니다."}
                </p>
            </div>

            <div className="rounded-xl border border-border bg-background p-5">
                {scope === "global" ? (
                    <MediaMissionFieldBuilder key={`${mediaId}-global`} mediaId={mediaId} productId={null} />
                ) : selectedProductId ? (
                    <MediaMissionFieldBuilder
                        key={`${mediaId}-${selectedProductId}`}
                        mediaId={mediaId}
                        productId={selectedProductId}
                        productFieldOptions={productFields.map((f) => ({ key: f.fieldKey, label: f.label }))}
                    />
                ) : (
                    <p className="py-12 text-center text-[13.5px] text-muted">상품을 선택하세요.</p>
                )}
            </div>
        </div>
    );
}
