"use client";

import { MediaPayloadFieldBuilder } from "@/components/media/MediaPayloadFieldBuilder";
import type { LinkedProduct, ProductField } from "../_types";

type Props = {
    mediaId: number;
    linkedProducts: LinkedProduct[];
    selectedProductId: number | null;
    onSelectProduct: (id: number | null) => void;
    productFields: ProductField[];
};

export function PayloadTab({ mediaId, linkedProducts, selectedProductId, onSelectProduct, productFields }: Props) {
    if (linkedProducts.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-border bg-background-secondary p-12 text-center">
                <p className="text-[14px] text-muted">먼저 상품 편집 페이지에서 이 매체를 &quot;노출 매체&quot;로 연결하세요.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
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
                <p className="mt-2 text-[12px] text-muted">선택한 상품의 동적 필드를 매체 페이로드와 매핑합니다.</p>
            </div>

            {selectedProductId && (
                <div className="rounded-xl border border-border bg-background p-5">
                    <MediaPayloadFieldBuilder
                        key={`${mediaId}-${selectedProductId}`}
                        mediaId={mediaId}
                        productId={selectedProductId}
                        productFieldOptions={productFields.map((f) => ({ key: f.fieldKey, label: f.label }))}
                    />
                </div>
            )}
        </div>
    );
}
