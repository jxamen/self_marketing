"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { ProductsPagination, ProductsViewProps } from "./products-shared";

export function ProductsDefault({ products, pagination, loading, onPage }: ProductsViewProps) {
    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">유형</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">단가</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">주문수 범위</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">최소 기간</th>
                            <th className="px-5 py-3 text-center font-medium text-foreground-secondary">주문</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {loading ? (
                            <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</td></tr>
                        ) : products.length === 0 ? (
                            <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">이용 가능한 상품이 없습니다</td></tr>
                        ) : products.map((p, idx) => (
                            <tr key={p.id} className="transition-colors hover:bg-background-secondary">
                                <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                <td className="px-4 py-3">
                                    <div className="font-medium text-heading">{p.title}</div>
                                    {p.description && <div className="mt-0.5 line-clamp-1 text-[12px] text-muted">{p.description}</div>}
                                </td>
                                <td className="px-4 py-3"><div className="text-foreground">{p.productTypeName ?? p.productType}</div></td>
                                <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{p.salePrice.toLocaleString()}원</td>
                                <td className="px-4 py-3 text-center tabular-nums text-foreground">{p.minQuantity.toLocaleString()} ~ {p.maxQuantity.toLocaleString()}</td>
                                <td className="px-4 py-3 text-center tabular-nums text-foreground">{p.minDays > 1 ? `${p.minDays}일` : "-"}</td>
                                <td className="px-5 py-3 text-center">
                                    <Link href={`/client/products/${p.id}`}
                                        className="rounded-lg bg-primary px-4 py-1.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
                                        주문하기
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <ProductsPaginator pagination={pagination} onPage={onPage} />
        </div>
    );
}

export function ProductsPaginator({ pagination, onPage }: { pagination: ProductsPagination; onPage: (n: number) => void }) {
    if (pagination.total_pages <= 1) return null;
    return (
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
            <p className="text-[14px] text-muted">전체 {pagination.total}개</p>
            <div className="flex items-center gap-1">
                <button disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}
                    className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                <button disabled={pagination.page >= pagination.total_pages} onClick={() => onPage(pagination.page + 1)}
                    className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
            </div>
        </div>
    );
}
