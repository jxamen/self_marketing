"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type DistPricing = {
    distributorId: number;
    distributorName: string | null;
    salePrice: number;
    isVisible: number;
};

type Distributor = {
    id: number;
    name: string;
};

type Props = {
    productId: number | null;
    productTitle: string;
    minPrice: number;
    baseCost: number;
    onClose: () => void;
};

export function ProductPricingModal({ productId, productTitle, minPrice, baseCost, onClose }: Props) {
    const [distributors, setDistributors] = useState<Distributor[]>([]);
    const [loading, setLoading] = useState(true);
    const [priceEdits, setPriceEdits] = useState<Record<number, { salePrice: string; isVisible: number }>>({});
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [bulkPrice, setBulkPrice] = useState("");
    const [bulkVisible, setBulkVisible] = useState(true);

    useEffect(() => {
        if (!productId) return;
        setLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        (async () => {
            try {
                const [pricingRes, distRes] = await Promise.all([
                    apiFetch(`/api/v1/hq/products/${productId}/pricing`),
                    apiFetch("/api/v1/hq/distributors?perPage=1000&status=active"),
                ]);
                const pricingJson = await pricingRes.json() as { data?: DistPricing[] };
                const distJson = await distRes.json() as { data?: Distributor[] };

                if (distJson.data) setDistributors(distJson.data);

                const edits: Record<number, { salePrice: string; isVisible: number }> = {};
                if (pricingJson.data) {
                    for (const p of pricingJson.data) {
                        edits[p.distributorId] = { salePrice: String(p.salePrice), isVisible: p.isVisible };
                    }
                }
                setPriceEdits(edits);
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, [productId]);

    if (!productId) return null;

    const handleSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        const toSave = Object.entries(priceEdits)
            .filter(([, v]) => v.salePrice && Number(v.salePrice) > 0)
            .map(([distId, v]) => ({
                distributorId: Number(distId),
                salePrice: Number(v.salePrice),
                isVisible: v.isVisible,
            }));

        if (toSave.length === 0) {
            setErrorMsg("저장할 단가가 없습니다");
            setSaving(false);
            return;
        }

        try {
            let ok = 0;
            for (const item of toSave) {
                const res = await apiFetch(`/api/v1/hq/distributors/${item.distributorId}/products`, {
                    method: "PUT",
                    body: JSON.stringify({ products: [{ productId, salePrice: item.salePrice, isVisible: item.isVisible }] }),
                });
                if (res.ok) ok++;
            }
            setSuccessMsg(`${ok}개 총판 단가가 저장되었습니다`);
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(false); }
    };

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">총판별 단가 설정</h2>
                        <p className="mt-0.5 text-[14px] text-muted">
                            {productTitle} — 원가 {formatAmount(baseCost)} / 최소 판매가 {formatAmount(minPrice)}
                        </p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto">
                    {errorMsg && <div className="mx-6 mt-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
                    {successMsg && <div className="mx-6 mt-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                    {/* 일괄 설정 */}
                    {!loading && distributors.length > 0 && (
                        <div className="flex items-center gap-3 border-b border-border px-6 py-3 bg-background-secondary/50">
                            <span className="text-[14px] text-muted whitespace-nowrap">일괄 설정</span>
                            <input type="number" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)}
                                placeholder={String(minPrice)} min={minPrice} step="100"
                                className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                            <label className="flex items-center gap-1.5 text-[14px] text-foreground">
                                <input type="checkbox" checked={bulkVisible} onChange={(e) => setBulkVisible(e.target.checked)}
                                    className="h-4 w-4 rounded border-border accent-primary" />
                                노출
                            </label>
                            <button onClick={() => {
                                const edits: Record<number, { salePrice: string; isVisible: number }> = {};
                                for (const d of distributors) {
                                    edits[d.id] = { salePrice: bulkPrice || String(minPrice), isVisible: bulkVisible ? 1 : 0 };
                                }
                                setPriceEdits(edits);
                            }} className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                전체 적용
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : distributors.length === 0 ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">등록된 총판이 없습니다</p>
                    ) : (
                        <table className="w-full text-[14px]">
                            <thead>
                                <tr className="border-b border-border bg-background-secondary">
                                    <th className="px-6 py-3 text-left font-medium text-foreground-secondary">총판명</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">판매가</th>
                                    <th className="px-4 py-3 text-center font-medium text-foreground-secondary">노출</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light">
                                {distributors.map((d) => {
                                    const edit = priceEdits[d.id];
                                    const hasPrice = edit && edit.salePrice && Number(edit.salePrice) > 0;
                                    return (
                                        <tr key={d.id} className={`transition-colors hover:bg-background-secondary ${hasPrice ? "bg-primary/[0.02]" : ""}`}>
                                            <td className="px-6 py-3 font-medium text-heading">{d.name}</td>
                                            <td className="px-4 py-2 text-right">
                                                <input type="number"
                                                    value={edit?.salePrice ?? ""}
                                                    onChange={(e) => setPriceEdits((prev) => ({
                                                        ...prev,
                                                        [d.id]: { salePrice: e.target.value, isVisible: prev[d.id]?.isVisible ?? 1 },
                                                    }))}
                                                    placeholder={String(minPrice)}
                                                    min={minPrice} step="100"
                                                    className="w-32 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <input type="checkbox"
                                                    checked={(edit?.isVisible ?? 1) === 1}
                                                    onChange={(e) => setPriceEdits((prev) => ({
                                                        ...prev,
                                                        [d.id]: { salePrice: prev[d.id]?.salePrice ?? "", isVisible: e.target.checked ? 1 : 0 },
                                                    }))}
                                                    className="h-4 w-4 rounded border-border accent-primary" />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
                    <button onClick={onClose}
                        className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        닫기
                    </button>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "일괄 저장"}
                    </button>
                </div>
            </div>
        </div>
    );
}
