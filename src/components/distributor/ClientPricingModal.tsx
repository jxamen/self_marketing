"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type ClientPrice = {
    productId: number;
    productTitle: string;
    productType: string;
    salePrice: number;        // 총판 매입가
    retailPrice: number | null; // 총판 기본 판매가
    customPrice: number | null; // 회원별 커스텀 단가
};

type Props = {
    clientId: number | null;
    clientName: string;
    onClose: () => void;
};

/**
 * 특정 회원의 상품별 단가 설정 모달
 * (총판 관리자가 회원별 커스텀 가격 설정)
 */
export function ClientPricingModal({ clientId, clientName, onClose }: Props) {
    const [products, setProducts] = useState<ClientPrice[]>([]);
    const [loading, setLoading] = useState(true);
    const [priceEdits, setPriceEdits] = useState<Record<number, string>>({});
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [bulkPrice, setBulkPrice] = useState("");

    useEffect(() => {
        if (!clientId) return;
        setLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        apiFetch(`/api/v1/distributor/client-prices?clientId=${clientId}`)
            .then((r) => r.json() as Promise<{ data?: ClientPrice[] }>)
            .then((json) => {
                if (json.data) {
                    setProducts(json.data);
                    const edits: Record<number, string> = {};
                    for (const p of json.data) {
                        // 커스텀 단가 있으면 사용, 없으면 기본 판매가(retailPrice ?? salePrice)
                        edits[p.productId] = String(p.customPrice ?? p.retailPrice ?? p.salePrice);
                    }
                    setPriceEdits(edits);
                }
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [clientId]);

    if (!clientId) return null;

    const handleSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            let ok = 0;
            let fail = 0;

            for (const [productId, price] of Object.entries(priceEdits)) {
                if (!price || Number(price) <= 0) continue;

                const res = await apiFetch("/api/v1/distributor/client-prices", {
                    method: "PUT",
                    body: JSON.stringify({
                        clientId,
                        productId: Number(productId),
                        customPrice: Number(price),
                    }),
                });

                if (res.ok) ok++;
                else fail++;
            }

            // 빈 값은 삭제 (기본가 복원)
            for (const p of products) {
                const edited = priceEdits[p.productId];
                if ((!edited || edited === "") && p.customPrice != null) {
                    await apiFetch("/api/v1/distributor/client-prices", {
                        method: "DELETE",
                        body: JSON.stringify({ clientId, productId: p.productId }),
                    });
                    ok++;
                }
            }

            if (fail > 0) setErrorMsg(`${fail}건 저장 실패`);
            else setSuccessMsg(`${ok}건 저장 완료`);
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(false); }
    };

    const handleBulkApply = () => {
        if (!bulkPrice) return;
        const edits: Record<number, string> = {};
        for (const p of products) {
            edits[p.productId] = bulkPrice;
        }
        setPriceEdits(edits);
    };

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">회원별 단가 설정</h2>
                        <p className="mt-0.5 text-[14px] text-muted">{clientName} — 개별 단가를 설정합니다</p>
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
                    {!loading && products.length > 0 && (
                        <div className="flex items-center gap-3 border-b border-border bg-background-secondary/50 px-6 py-3">
                            <span className="whitespace-nowrap text-[14px] text-muted">일괄 설정</span>
                            <input type="number" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)}
                                placeholder="단가 입력" step="100"
                                className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                            <button onClick={handleBulkApply}
                                className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                전체 적용
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : products.length === 0 ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">판매 상품이 없습니다</p>
                    ) : (
                        <table className="w-full text-[14px]">
                            <thead>
                                <tr className="border-b border-border bg-background-secondary">
                                    <th className="px-6 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">기본 판매가</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">회원 단가</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light">
                                {products.map((p) => {
                                    const defaultPrice = p.retailPrice ?? p.salePrice;
                                    const edited = priceEdits[p.productId];
                                    const hasCustom = edited && edited !== "" && Number(edited) !== defaultPrice;

                                    return (
                                        <tr key={p.productId} className={`transition-colors hover:bg-background-secondary ${hasCustom ? "bg-primary/[0.02]" : ""}`}>
                                            <td className="px-6 py-3">
                                                <div className="font-medium text-heading">{p.productTitle}</div>
                                                <div className="text-[12px] text-muted">{p.productType}</div>
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(defaultPrice)}</td>
                                            <td className="px-4 py-2 text-right">
                                                <input type="number"
                                                    value={edited ?? ""}
                                                    onChange={(e) => setPriceEdits((prev) => ({ ...prev, [p.productId]: e.target.value }))}
                                                    placeholder={String(defaultPrice)}
                                                    min={p.salePrice} step="100"
                                                    className="w-32 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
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
