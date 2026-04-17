"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { ProductsDefault } from "@/components/client-templates/products/ProductsDefault";
import { ProductsCardGrid } from "@/components/client-templates/products/ProductsCardGrid";
import { ProductsCompactList } from "@/components/client-templates/products/ProductsCompactList";
import { ProductsMagazine } from "@/components/client-templates/products/ProductsMagazine";
import { ProductsHorizontal } from "@/components/client-templates/products/ProductsHorizontal";
import { ProductsTileMini } from "@/components/client-templates/products/ProductsTileMini";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import type { ProductItem, ProductsPagination } from "@/components/client-templates/products/products-shared";

type Product = ProductItem;
type Pagination = ProductsPagination;

export default function ClientProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const templates = useClientTemplates();

    const fetchProducts = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (typeFilter) params.set("productType", typeFilter);
            if (search) params.set("search", search);
            const res = await apiFetch(`/api/v1/client/products?${params}`);
            const json = await res.json() as { data?: Product[]; pagination?: Pagination };
            if (json.data) { setProducts(json.data); if (json.pagination) setPagination(json.pagination); }
        } catch (e) { console.error("상품 목록 로드 실패:", e); }
        finally { setLoading(false); }
    }, [typeFilter, search]);

    useEffect(() => { fetchProducts(); }, [fetchProducts]);

    return (
        <TemplateColorScope slot="products">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">상품</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">주문할 상품을 선택하세요</p>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 유형</option>
                    <option value="REWARD">참여형 리워드</option>
                    <option value="EXPERIENCE">체험단</option>
                    <option value="SNS">SNS</option>
                    <option value="BLOG_REVIEW">블로그 리뷰</option>
                </select>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                        placeholder="상품명 검색..."
                        className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setSearch(searchInput)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* Variant 렌더 */}
            {(() => {
                const viewProps = { products, pagination, loading, onPage: fetchProducts };
                if (templates.products === "card-grid") return <ProductsCardGrid {...viewProps} />;
                if (templates.products === "compact-list") return <ProductsCompactList {...viewProps} />;
                if (templates.products === "magazine") return <ProductsMagazine {...viewProps} />;
                if (templates.products === "horizontal") return <ProductsHorizontal {...viewProps} />;
                if (templates.products === "tile-mini") return <ProductsTileMini {...viewProps} />;
                return <ProductsDefault {...viewProps} />;
            })()}
        </div>
        </TemplateColorScope>
    );
}
