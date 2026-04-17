"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsViewProps } from "./products-shared";
import { ProductsPaginator } from "./ProductsDefault";

export function ProductsHorizontal({ products, pagination, loading, onPage }: ProductsViewProps) {
    return (
        <div className="space-y-3">
            {loading ? (
                <Empty msg="로딩 중..." />
            ) : products.length === 0 ? (
                <Empty msg="이용 가능한 상품이 없습니다" />
            ) : products.map((p) => (
                <div key={p.id} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-md md:flex-row md:items-center md:p-5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[20px] font-bold text-primary">
                        {(p.productTypeName ?? p.productType ?? "?").slice(0, 1)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[12px] font-medium text-primary">{p.productTypeName ?? p.productType}</span>
                            {p.minDays > 1 && <span className="text-[12px] text-muted">최소 {p.minDays}일</span>}
                        </div>
                        <h3 className="mt-1 truncate text-[16px] font-semibold text-heading">{p.title}</h3>
                        {p.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-foreground-secondary">{p.description}</p>}
                    </div>
                    <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
                        <div className="text-right">
                            <p className="text-[18px] font-bold tabular-nums text-heading">{p.salePrice.toLocaleString()}원</p>
                            <p className="text-[12px] text-muted">{p.minQuantity.toLocaleString()}~{p.maxQuantity.toLocaleString()}건</p>
                        </div>
                        <Link href={`/client/products/${p.id}`}
                            className="rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">주문하기</Link>
                    </div>
                </div>
            ))}
            {pagination.total_pages > 1 && (
                <div className="rounded-xl border border-border bg-background">
                    <ProductsPaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}

function Empty({ msg }: { msg: string }) {
    return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">{msg}</div>;
}
