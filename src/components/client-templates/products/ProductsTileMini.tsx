"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsViewProps } from "./products-shared";
import { ProductsPaginator } from "./ProductsDefault";

export function ProductsTileMini({ products, pagination, loading, onPage }: ProductsViewProps) {
    return (
        <div>
            {loading ? (
                <Empty msg="로딩 중..." />
            ) : products.length === 0 ? (
                <Empty msg="이용 가능한 상품이 없습니다" />
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {products.map((p) => (
                        <Link key={p.id} href={`/client/products/${p.id}`}
                            className="flex aspect-square flex-col justify-between rounded-xl border border-border bg-background p-3 transition-all hover:border-primary hover:shadow-md">
                            <div>
                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">{p.productTypeName ?? p.productType}</span>
                                <p className="mt-2 line-clamp-2 text-[13px] font-semibold text-heading">{p.title}</p>
                            </div>
                            <p className="mt-auto text-right text-[14px] font-bold tabular-nums text-heading">{p.salePrice.toLocaleString()}원</p>
                        </Link>
                    ))}
                </div>
            )}
            {pagination.total_pages > 1 && (
                <div className="mt-4 rounded-xl border border-border bg-background">
                    <ProductsPaginator pagination={pagination} onPage={onPage} />
                </div>
            )}
        </div>
    );
}

function Empty({ msg }: { msg: string }) {
    return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">{msg}</div>;
}
