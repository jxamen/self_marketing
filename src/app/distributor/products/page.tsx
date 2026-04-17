"use client";

import { useState, useEffect, useMemo } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { ProductClientPricingModal } from "@/components/distributor/ProductClientPricingModal";

type DistProduct = {
    id: number;
    distributorId: number;
    productId: number;
    salePrice: number;
    retailPrice: number | null;
    isVisible: number;
    productTitle: string;
    productType: string;
    productTypeName: string | null;
    subTypeCode: string | null;
    subTypeName: string | null;
    baseCost: number;
    minPrice: number;
};

type PricingTarget = {
    productId: number;
    productTitle: string;
    salePrice: number;
    retailPrice: number | null;
} | null;

export default function DistributorProductsPage() {
    const [products, setProducts] = useState<DistProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editPrice, setEditPrice] = useState("");
    const [saving, setSaving] = useState(false);
    const [pricingTarget, setPricingTarget] = useState<PricingTarget>(null);

    // 필터
    const [typeFilter, setTypeFilter] = useState("");
    const [subTypeFilter, setSubTypeFilter] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    const fetchProducts = () => {
        setLoading(true);
        apiFetch("/api/v1/distributor/products")
            .then((r) => r.json() as Promise<{ data?: DistProduct[] }>)
            .then((json) => { if (json.data) setProducts(json.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchProducts(); }, []);

    // 유형 목록 추출
    const productTypes = useMemo(() => {
        const map = new Map<string, string>();
        for (const p of products) map.set(p.productType, p.productTypeName ?? p.productType);
        return Array.from(map.entries());
    }, [products]);

    // 세부유형 목록 (선택된 유형 기준)
    const subTypes = useMemo(() => {
        const map = new Map<string, string>();
        for (const p of products) {
            if (typeFilter && p.productType !== typeFilter) continue;
            if (p.subTypeCode && p.subTypeName) map.set(p.subTypeCode, p.subTypeName);
        }
        return Array.from(map.entries());
    }, [products, typeFilter]);

    // 필터링된 상품
    const filtered = useMemo(() => {
        return products.filter((p) => {
            if (typeFilter && p.productType !== typeFilter) return false;
            if (subTypeFilter && p.subTypeCode !== subTypeFilter) return false;
            if (search && !p.productTitle.toLowerCase().includes(search.toLowerCase())) return false;
            return true;
        });
    }, [products, typeFilter, subTypeFilter, search]);

    const handleSave = async (p: DistProduct) => {
        const price = Number(editPrice);
        if (!price || price < p.salePrice) {
            alert(`판매가는 매입가(${p.salePrice.toLocaleString()}원) 이상이어야 합니다`);
            return;
        }
        setSaving(true);
        try {
            const res = await apiFetch("/api/v1/distributor/products", {
                method: "PATCH",
                body: JSON.stringify({ productId: p.productId, retailPrice: price }),
            });
            if (res.ok) {
                setEditingId(null);
                fetchProducts();
            } else {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "저장에 실패했습니다");
            }
        } catch { alert("네트워크 오류"); }
        finally { setSaving(false); }
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">상품 관리</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">판매 상품 및 판매가를 관리합니다</p>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setSubTypeFilter(""); }}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상품 유형</option>
                    {productTypes.map(([code, name]) => (
                        <option key={code} value={code}>{name}</option>
                    ))}
                </select>
                {subTypes.length > 0 && (
                    <select value={subTypeFilter} onChange={(e) => setSubTypeFilter(e.target.value)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                        <option value="">전체 세부 유형</option>
                        {subTypes.map(([code, name]) => (
                            <option key={code} value={code}>{name}</option>
                        ))}
                    </select>
                )}
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                        placeholder="상품명 검색..."
                        className="w-48 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setSearch(searchInput)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1000px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품 유형</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">매입가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">판매가</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">노출</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">등록된 상품이 없습니다</td></tr>
                            ) : filtered.map((p) => {
                                const retail = p.retailPrice ?? p.salePrice;
                                const isEditing = editingId === p.id;

                                return (
                                    <tr key={p.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{p.productId}</td>
                                        <td className="px-4 py-3">
                                            <div className="text-foreground">{p.productTypeName ?? p.productType}</div>
                                            {p.subTypeName && <div className="text-muted">{p.subTypeName}</div>}
                                        </td>
                                        <td className="px-4 py-3 font-medium text-heading">{p.productTitle}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{p.salePrice.toLocaleString()}원</td>
                                        <td className="px-4 py-3 text-right">
                                            {isEditing ? (
                                                <input type="number" value={editPrice}
                                                    onChange={(e) => setEditPrice(e.target.value)}
                                                    min={p.salePrice} step={1}
                                                    className="w-28 rounded-lg border border-primary bg-background px-2 py-1 text-right text-[14px] tabular-nums text-foreground outline-none"
                                                    autoFocus
                                                    onKeyDown={(e) => { if (e.key === "Enter") handleSave(p); if (e.key === "Escape") setEditingId(null); }}
                                                />
                                            ) : (
                                                <span className="tabular-nums font-medium text-heading">{retail.toLocaleString()}원</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${p.isVisible ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                                                {p.isVisible ? "노출" : "숨김"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                {isEditing ? (
                                                    <>
                                                        <button onClick={() => handleSave(p)} disabled={saving}
                                                            className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5 disabled:opacity-40">저장</button>
                                                        <button onClick={() => setEditingId(null)}
                                                            className="rounded px-2 py-1 text-[14px] text-muted hover:bg-background-secondary">취소</button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button onClick={() => { setEditingId(p.id); setEditPrice(String(retail)); }}
                                                            className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">판매가</button>
                                                        <button onClick={() => setPricingTarget({ productId: p.productId, productTitle: p.productTitle, salePrice: p.salePrice, retailPrice: p.retailPrice })}
                                                            className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">회원 단가</button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {pricingTarget && (
                <ProductClientPricingModal
                    productId={pricingTarget.productId}
                    productTitle={pricingTarget.productTitle}
                    salePrice={pricingTarget.salePrice}
                    retailPrice={pricingTarget.retailPrice}
                    onClose={() => setPricingTarget(null)}
                />
            )}
        </div>
    );
}
