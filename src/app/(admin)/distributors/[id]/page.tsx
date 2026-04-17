"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type Distributor = { id: number; name: string };

type HqProduct = {
    id: number;
    productType: string;
    subTypeCode: string | null;
    title: string;
    baseCost: number;
    minPrice: number;
    isActive: number;
};

type DistProduct = {
    productId: number;
    salePrice: number;
    isVisible: number;
};

export default function DistributorProductsPage() {
    const { id } = useParams<{ id: string }>();

    const [dist, setDist] = useState<Distributor | null>(null);
    const [allProducts, setAllProducts] = useState<HqProduct[]>([]);
    const [pTypes, setPTypes] = useState<{ code: string; name: string }[]>([]);
    const [subTypes, setSubTypes] = useState<{ code: string; name: string; productType: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [prodFilter, setProdFilter] = useState({ productType: "", subTypeCode: "" });
    const [priceEdits, setPriceEdits] = useState<Record<number, { salePrice: string; isVisible: number }>>({});
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    useEffect(() => {
        (async () => {
            try {
                const [distRes, distProdRes, allRes, ptRes, stRes] = await Promise.all([
                    apiFetch(`/api/v1/hq/distributors/${id}`),
                    apiFetch(`/api/v1/hq/distributors/${id}/products`),
                    apiFetch("/api/v1/hq/products?perPage=1000&isActive=1"),
                    apiFetch("/api/v1/hq/product-types"),
                    apiFetch("/api/v1/hq/sub-types"),
                ]);
                const distJson = await distRes.json() as { data?: Distributor };
                const distProdJson = await distProdRes.json() as { data?: DistProduct[] };
                const allJson = await allRes.json() as { data?: HqProduct[] };
                const ptJson = await ptRes.json() as { data?: { code: string; name: string }[] };
                const stJson = await stRes.json() as { data?: { code: string; name: string; productType: string }[] };

                if (distJson.data) setDist(distJson.data);
                if (allJson.data) setAllProducts(allJson.data);
                if (ptJson.data) setPTypes(ptJson.data);
                if (stJson.data) setSubTypes(stJson.data);

                const edits: Record<number, { salePrice: string; isVisible: number }> = {};
                if (distProdJson.data) {
                    for (const dp of distProdJson.data) {
                        edits[dp.productId] = { salePrice: String(dp.salePrice), isVisible: dp.isVisible };
                    }
                }
                setPriceEdits(edits);
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, [id]);

    const handleBulkSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        const productsToSave = Object.entries(priceEdits)
            .filter(([, v]) => v.salePrice && Number(v.salePrice) > 0)
            .map(([productId, v]) => ({
                productId: Number(productId),
                salePrice: Number(v.salePrice),
                isVisible: v.isVisible,
            }));

        if (productsToSave.length === 0) {
            setErrorMsg("저장할 상품이 없습니다. 판매가를 입력해주세요.");
            setSaving(false);
            return;
        }

        try {
            const res = await apiFetch(`/api/v1/hq/distributors/${id}/products`, {
                method: "PUT",
                body: JSON.stringify({ products: productsToSave }),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "저장 실패"); return; }
            setSuccessMsg(`${productsToSave.length}개 상품 단가가 저장되었습니다`);
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(false); }
    };

    const filteredProducts = allProducts.filter((p) => {
        if (prodFilter.productType && p.productType !== prodFilter.productType) return false;
        if (prodFilter.subTypeCode && p.subTypeCode !== prodFilter.subTypeCode) return false;
        return true;
    });

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";

    if (loading) {
        return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <Link href="/distributors" className="text-[14px] text-primary hover:underline">&larr; 총판 목록</Link>
                <div className="mt-2 flex items-center justify-between">
                    <h1 className="text-2xl text-heading">{dist?.name ?? "총판"} — 상품 단가 설정</h1>
                    <div className="flex items-center gap-2">
                        <Link href={`/distributors/${id}/design`}
                            className="rounded-lg border border-border px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">디자인</Link>
                    </div>
                </div>
            </div>

            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={prodFilter.productType}
                    onChange={(e) => setProdFilter({ productType: e.target.value, subTypeCode: "" })}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상품 유형</option>
                    {pTypes.map((pt) => <option key={pt.code} value={pt.code}>{pt.name}</option>)}
                </select>
                <select value={prodFilter.subTypeCode}
                    onChange={(e) => setProdFilter((p) => ({ ...p, subTypeCode: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 세부 유형</option>
                    {subTypes
                        .filter((st) => !prodFilter.productType || st.productType === prodFilter.productType)
                        .map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
                </select>
                <div className="ml-auto">
                    <button onClick={handleBulkSave} disabled={saving}
                        className="rounded-lg bg-primary px-5 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "일괄 저장"}
                    </button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">유형</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">원가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">최소 판매가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총판 판매가</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">노출</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {filteredProducts.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">조건에 맞는 상품이 없습니다</td></tr>
                            ) : filteredProducts.map((p) => {
                                const edit = priceEdits[p.id];
                                const hasPrice = edit && edit.salePrice && Number(edit.salePrice) > 0;
                                const ptName = pTypes.find((pt) => pt.code === p.productType)?.name ?? p.productType;
                                return (
                                    <tr key={p.id} className={`transition-colors hover:bg-background-secondary ${hasPrice ? "bg-primary/[0.02]" : ""}`}>
                                        <td className="px-5 py-3 tabular-nums text-muted">{p.id}</td>
                                        <td className="px-4 py-3 font-medium text-heading">{p.title}</td>
                                        <td className="px-4 py-3 text-foreground">
                                            <span className="rounded-md bg-background-secondary px-2 py-0.5 text-[13px]">{ptName}</span>
                                            {p.subTypeCode && <span className="ml-1.5 text-[13px] text-muted">{p.subTypeCode}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(p.baseCost)}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(p.minPrice)}</td>
                                        <td className="px-4 py-2 text-right">
                                            <input type="number"
                                                value={edit?.salePrice ?? ""}
                                                onChange={(e) => setPriceEdits((prev) => ({
                                                    ...prev,
                                                    [p.id]: { salePrice: e.target.value, isVisible: prev[p.id]?.isVisible ?? 1 },
                                                }))}
                                                placeholder={String(p.minPrice)}
                                                min={p.minPrice} step="100"
                                                className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <input type="checkbox"
                                                checked={(edit?.isVisible ?? 1) === 1}
                                                onChange={(e) => setPriceEdits((prev) => ({
                                                    ...prev,
                                                    [p.id]: { salePrice: prev[p.id]?.salePrice ?? "", isVisible: e.target.checked ? 1 : 0 },
                                                }))}
                                                className="h-4 w-4 rounded border-border accent-primary" />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
