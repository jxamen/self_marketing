"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsViewProps } from "./products-shared";
import { ProductsPaginator } from "./ProductsDefault";

export function ProductsCompactList({ products, pagination, loading, onPage }: ProductsViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <ul className="divide-y divide-border-light">
                {loading ? (
                    <li className="px-5 py-10 text-center text-[14px] text-muted">로딩 중...</li>
                ) : products.length === 0 ? (
                    <li className="px-5 py-10 text-center text-[14px] text-muted">이용 가능한 상품이 없습니다</li>
                ) : products.map((p) => (
                    <li key={p.id}>
                        <Link href={`/client/products/${p.id}`}
                            className="flex items-center gap-4 px-5 py-3 text-[14px] transition-colors hover:bg-background-secondary">
                            <span className="w-20 truncate text-[12px] text-muted">{p.productTypeName ?? p.productType}</span>
                            <span className="flex-1 truncate font-medium text-heading">{p.title}</span>
                            <span className="w-32 text-right tabular-nums text-[13px] text-muted">{p.minQuantity.toLocaleString()} ~ {p.maxQuantity.toLocaleString()}건</span>
                            <span className="w-24 text-right tabular-nums font-semibold text-heading">{p.salePrice.toLocaleString()}원</span>
                            <span className="rounded-md bg-primary/10 px-2.5 py-1 text-[12px] font-medium text-primary group-hover:bg-primary group-hover:text-primary-foreground">주문 →</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <ProductsPaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}
