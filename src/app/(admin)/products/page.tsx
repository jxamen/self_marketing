"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { PRODUCT_TYPE_LABELS } from "@/components/products/ProductForm";
import { SubTypeModal } from "@/components/products/SubTypeModal";
import { ProductTypeModal } from "@/components/products/ProductTypeModal";
import { ProductPricingModal } from "@/components/products/ProductPricingModal";

type PType = {
    id: number;
    code: string;
    name: string;
    isActive: number;
};

type SubType = {
    id: number;
    productType: string;
    code: string;
    name: string;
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
    defaultFulfillment: number;
    isActive: number;
    createdAt: string;
    updatedAt: string;
};

type Pagination = {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
};

export default function ProductsPage() {
    return (
        <Suspense fallback={
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        }>
            <ProductsContent />
        </Suspense>
    );
}

function ProductsContent() {
    const [products, setProducts] = useState<Product[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ productType: "", isActive: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const searchParams = useSearchParams();
    const [subTypeModalOpen, setSubTypeModalOpen] = useState(searchParams.get("openSubType") === "1");
    const [typeModalOpen, setTypeModalOpen] = useState(false);
    const [pricingProduct, setPricingProduct] = useState<{ id: number; title: string; minPrice: number; baseCost: number } | null>(null);
    const [pTypes, setPTypes] = useState<PType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);

    useEffect(() => {
        Promise.all([
            apiFetch("/api/v1/hq/product-types").then((r) => r.json() as Promise<{ data?: PType[] }>),
            apiFetch("/api/v1/hq/sub-types").then((r) => r.json() as Promise<{ data?: SubType[] }>),
        ]).then(([ptJson, stJson]) => {
            if (ptJson.data) setPTypes(ptJson.data);
            if (stJson.data) setSubTypes(stJson.data);
        }).catch(() => {});
    }, []);

    const getProductTypeName = (code: string) => {
        return pTypes.find((p) => p.code === code)?.name ?? PRODUCT_TYPE_LABELS[code] ?? code;
    };

    const getSubTypeName = (code: string | null) => {
        if (!code) return "";
        return subTypes.find((s) => s.code === code)?.name ?? code;
    };

    const fetchProducts = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.productType) params.set("productType", filters.productType);
            if (filters.isActive) params.set("isActive", filters.isActive);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/products?${params}`);
            const json = await res.json() as { data?: Product[]; pagination?: Pagination };
            if (json.data) {
                setProducts(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("상품 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchProducts(); }, [fetchProducts]);

    const handleSearch = () => { setFilters((prev) => ({ ...prev, search: searchInput })); };

    const handleClone = async (id: number) => {
        try {
            const res = await apiFetch(`/api/v1/hq/products/${id}`);
            const json = await res.json() as { data?: Record<string, unknown> };
            if (!json.data) return;
            const rest = { ...json.data };
            delete rest.id;
            delete rest.createdAt;
            delete rest.updatedAt;
            delete rest.createdBy;
            delete rest.isActive;
            delete rest.fields;
            const cloneRes = await apiFetch("/api/v1/hq/products", {
                method: "POST",
                body: JSON.stringify({ ...rest, title: rest.title + "_복사" }),
            });
            if (cloneRes.ok) fetchProducts(pagination.page);
        } catch { /* ignore */ }
    };

    const handleHardDelete = async (id: number) => {
        if (!confirm("이 상품을 완전히 삭제하시겠습니까? 동적 필드도 함께 삭제됩니다.")) return;
        const res = await apiFetch(`/api/v1/hq/products/${id}?hard=1`, { method: "DELETE" });
        if (!res.ok) {
            const json = await res.json() as { error?: { message: string } };
            alert(json.error?.message ?? "삭제에 실패했습니다");
            return;
        }
        fetchProducts(pagination.page);
    };

    const handleToggleActive = async (id: number, currentActive: number) => {
        const newActive = currentActive ? 0 : 1;
        const msg = newActive ? "이 상품을 활성화하시겠습니까?" : "이 상품을 비활성화하시겠습니까?";
        if (!confirm(msg)) return;
        await apiFetch(`/api/v1/hq/products/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ isActive: newActive }),
        });
        fetchProducts(pagination.page);
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">상품 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">미션 상품을 등록하고 관리합니다</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => setTypeModalOpen(true)}
                        className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        상품 유형 관리
                    </button>
                    <button onClick={() => setSubTypeModalOpen(true)}
                        className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        세부 유형 관리
                    </button>
                    <Link href="/products/new"
                        className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                        + 상품 등록
                    </Link>
                </div>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.productType} onChange={(e) => setFilters((prev) => ({ ...prev, productType: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상품 유형</option>
                    {pTypes.filter((p) => p.isActive === 1).map((pt) => (
                        <option key={pt.code} value={pt.code}>{pt.name}</option>
                    ))}
                </select>
                <select value={filters.isActive} onChange={(e) => setFilters((prev) => ({ ...prev, isActive: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="1">활성</option>
                    <option value="0">비활성</option>
                </select>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="상품명 검색..."
                        className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={handleSearch}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품 유형</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">원가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">최소 판매가</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">주문수 범위</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">관리</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">상태</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</td></tr>
                            ) : products.length === 0 ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-[14px] text-muted">등록된 상품이 없습니다</td></tr>
                            ) : (
                                products.map((product, idx) => (
                                    <tr key={product.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{pagination.total - ((pagination.page - 1) * pagination.per_page + idx)}</td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {getProductTypeName(product.productType)}
                                            </div>
                                            {product.subTypeCode && (
                                                <div className="text-[12px] text-muted">
                                                    {getSubTypeName(product.subTypeCode)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-medium text-heading">
                                            <Link href={`/products/${product.id}/edit`} className="hover:text-primary">{product.title}</Link>
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{product.baseCost.toLocaleString()}원</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{product.minPrice.toLocaleString()}원</td>
                                        <td className="px-4 py-3 text-center tabular-nums text-foreground text-[14px]">
                                            {(product.minQuantity ?? 10).toLocaleString()}~{(product.maxQuantity ?? 10000).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Link href={`/products/${product.id}/edit`} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">수정</Link>
                                                <button onClick={() => setPricingProduct({ id: product.id, title: product.title, minPrice: product.minPrice, baseCost: product.baseCost })}
                                                    className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">단가</button>
                                                <button onClick={() => handleClone(product.id)} className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">복제</button>
                                                <button onClick={() => handleHardDelete(product.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <button onClick={() => handleToggleActive(product.id, product.isActive)}
                                                className={`rounded-full px-3 py-1 text-[14px] font-semibold transition-colors ${product.isActive ? "bg-success/10 text-success hover:bg-success/20" : "bg-muted/10 text-muted hover:bg-muted/20"}`}>
                                                {product.isActive ? "활성" : "비활성"}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">
                            전체 {pagination.total}개 중 {(pagination.page - 1) * pagination.per_page + 1}-{Math.min(pagination.page * pagination.per_page, pagination.total)}개
                        </p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchProducts(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const startPage = Math.max(1, pagination.page - 2);
                                const pageNum = startPage + i;
                                if (pageNum > pagination.total_pages) return null;
                                return (
                                    <button key={pageNum} onClick={() => fetchProducts(pageNum)}
                                        className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${pageNum === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchProducts(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            <ProductTypeModal open={typeModalOpen} onClose={() => setTypeModalOpen(false)} />
            <ProductPricingModal
                productId={pricingProduct?.id ?? null}
                productTitle={pricingProduct?.title ?? ""}
                minPrice={pricingProduct?.minPrice ?? 0}
                baseCost={pricingProduct?.baseCost ?? 0}
                onClose={() => setPricingProduct(null)}
            />
            <SubTypeModal open={subTypeModalOpen} onClose={() => setSubTypeModalOpen(false)} />
        </div>
    );
}
