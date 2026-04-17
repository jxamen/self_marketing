"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsViewProps } from "./products-shared";
import { ProductsPaginator } from "./ProductsDefault";

export function ProductsCardGrid({ products, pagination, loading, onPage }: ProductsViewProps) {
    return (
        <div>
            {loading ? (
                <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">로딩 중...</div>
            ) : products.length === 0 ? (
                <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">이용 가능한 상품이 없습니다</div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((p) => (
                        <div key={p.id} className="flex flex-col rounded-xl border border-border bg-background p-5 transition-shadow hover:shadow-md">
                            <div className="mb-3 flex items-center gap-2">
                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[12px] font-medium text-primary">
                                    {p.productTypeName ?? p.productType}
                                </span>
                                {p.minDays > 1 && (
                                    <span className="text-[12px] text-muted">최소 {p.minDays}일</span>
                                )}
                            </div>
                            <h3 className="text-[16px] font-semibold text-heading">{p.title}</h3>
                            {p.description && (
                                <p className="mt-1 line-clamp-2 text-[13px] text-foreground-secondary">{p.description}</p>
                            )}
                            <div className="mt-4 flex items-baseline justify-between">
                                <p className="text-[13px] text-muted">{p.minQuantity.toLocaleString()} ~ {p.maxQuantity.toLocaleString()}건</p>
                                <p className="text-[18px] font-bold tabular-nums text-heading">{p.salePrice.toLocaleString()}원</p>
                            </div>
                            <Link href={`/client/products/${p.id}`}
                                className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                주문하기 →
                            </Link>
                        </div>
                    ))}
                </div>
            )}
            {pagination.total_pages > 1 && (
                <div className="mt-5 rounded-xl border border-border bg-background">
                    <ProductsPaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}
