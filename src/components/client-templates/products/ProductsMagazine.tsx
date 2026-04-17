"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsViewProps } from "./products-shared";
import { ProductsPaginator } from "./ProductsDefault";

export function ProductsMagazine({ products, pagination, loading, onPage }: ProductsViewProps) {
    if (loading) return <Empty msg="로딩 중..." />;
    if (products.length === 0) return <Empty msg="이용 가능한 상품이 없습니다" />;
    const [hero, ...rest] = products;
    return (
        <div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Link href={`/client/products/${hero.id}`}
                    className="lg:col-span-2 flex min-h-[260px] flex-col justify-between rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-background p-6 transition-shadow hover:shadow-md">
                    <div>
                        <span className="rounded-full bg-primary px-3 py-1 text-[12px] font-semibold text-primary-foreground">PICK</span>
                        <h3 className="mt-3 text-[22px] font-semibold text-heading">{hero.title}</h3>
                        {hero.description && <p className="mt-2 line-clamp-3 text-[14px] text-foreground-secondary">{hero.description}</p>}
                    </div>
                    <div className="mt-4 flex items-baseline justify-between">
                        <span className="text-[13px] text-muted">{hero.productTypeName ?? hero.productType}</span>
                        <span className="text-[24px] font-bold tabular-nums text-heading">{hero.salePrice.toLocaleString()}원</span>
                    </div>
                </Link>
                <div className="flex flex-col gap-3">
                    {rest.slice(0, 3).map((p) => (
                        <Link key={p.id} href={`/client/products/${p.id}`}
                            className="rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-md">
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{p.productTypeName ?? p.productType}</span>
                            <p className="mt-2 truncate text-[14px] font-semibold text-heading">{p.title}</p>
                            <p className="mt-1 text-right text-[14px] font-semibold tabular-nums text-primary">{p.salePrice.toLocaleString()}원</p>
                        </Link>
                    ))}
                </div>
            </div>
            {rest.length > 3 && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {rest.slice(3).map((p) => (
                        <Link key={p.id} href={`/client/products/${p.id}`}
                            className="rounded-xl border border-border bg-background p-4 transition-colors hover:bg-background-secondary">
                            <p className="truncate text-[14px] font-medium text-heading">{p.title}</p>
                            <div className="mt-2 flex items-center justify-between text-[12px]">
                                <span className="text-muted">{p.productTypeName ?? p.productType}</span>
                                <span className="font-semibold tabular-nums text-foreground">{p.salePrice.toLocaleString()}원</span>
                            </div>
                        </Link>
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

function Empty({ msg }: { msg: string }) {
    return <div className="rounded-xl border border-border bg-background px-5 py-16 text-center text-[14px] text-muted">{msg}</div>;
}
