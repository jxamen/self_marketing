"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Member = {
    id: number;
    name: string;
    email: string;
};

type Props = {
    productId: number | null;
    productTitle: string;
    salePrice: number;
    retailPrice: number | null;
    onClose: () => void;
};

export function ProductClientPricingModal({ productId, productTitle, salePrice, retailPrice, onClose }: Props) {
    const [members, setMembers] = useState<Member[]>([]);
    const [customPrices, setCustomPrices] = useState<Record<number, number | null>>({});
    const [loading, setLoading] = useState(true);
    const [priceEdits, setPriceEdits] = useState<Record<number, string>>({});
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [bulkPrice, setBulkPrice] = useState("");

    const defaultPrice = retailPrice ?? salePrice;

    useEffect(() => {
        if (!productId) return;
        setLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        (async () => {
            try {
                const membersRes = await apiFetch("/api/v1/distributor/members?perPage=100");
                const membersJson = await membersRes.json() as { data?: Member[] };
                const memberList = membersJson.data ?? [];
                setMembers(memberList);

                // 각 회원의 커스텀 단가 조회 (병렬)
                const customs: Record<number, number | null> = {};
                const edits: Record<number, string> = {};

                await Promise.all(memberList.map(async (m) => {
                    try {
                        const res = await apiFetch(`/api/v1/distributor/client-prices?clientId=${m.id}`);
                        const json = await res.json() as { data?: Array<{ productId: number; customPrice: number | null }> };
                        const match = json.data?.find((p) => p.productId === productId);
                        customs[m.id] = match?.customPrice ?? null;
                        // 커스텀 단가가 있으면 그 값, 없으면 기본 판매가를 미리 입력
                        edits[m.id] = String(match?.customPrice ?? defaultPrice);
                    } catch {
                        customs[m.id] = null;
                        edits[m.id] = String(defaultPrice);
                    }
                }));

                setCustomPrices(customs);
                setPriceEdits(edits);
            } catch (e) { console.error("회원 단가 로드 실패:", e); }
            finally { setLoading(false); }
        })();
    }, [productId, defaultPrice]);

    if (!productId) return null;

    const handleSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            let ok = 0;
            for (const m of members) {
                const edited = priceEdits[m.id];
                const original = customPrices[m.id];
                const editedNum = Number(edited);

                // 기본가와 같으면 커스텀 삭제
                if (editedNum === defaultPrice && original != null) {
                    await apiFetch("/api/v1/distributor/client-prices", {
                        method: "DELETE",
                        body: JSON.stringify({ clientId: m.id, productId }),
                    });
                    ok++;
                } else if (editedNum !== defaultPrice && editedNum > 0) {
                    const res = await apiFetch("/api/v1/distributor/client-prices", {
                        method: "PUT",
                        body: JSON.stringify({ clientId: m.id, productId, customPrice: editedNum }),
                    });
                    if (res.ok) ok++;
                }
            }
            setSuccessMsg(`${ok}건 저장 완료`);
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
                        <h2 className="text-lg font-medium text-heading">회원별 단가 설정</h2>
                        <p className="mt-0.5 text-[14px] text-muted">
                            {productTitle} — 매입가 {formatAmount(salePrice)} / 기본 판매가 {formatAmount(defaultPrice)}
                        </p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto">
                    {errorMsg && <div className="mx-6 mt-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
                    {successMsg && <div className="mx-6 mt-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                    {!loading && members.length > 0 && (
                        <div className="flex items-center gap-3 border-b border-border bg-background-secondary/50 px-6 py-3">
                            <span className="whitespace-nowrap text-[14px] text-muted">일괄 설정</span>
                            <input type="number" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)}
                                placeholder={String(defaultPrice)} step="100"
                                className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                            <button onClick={() => {
                                const v = bulkPrice || String(defaultPrice);
                                const edits: Record<number, string> = {};
                                for (const m of members) edits[m.id] = v;
                                setPriceEdits(edits);
                            }} className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                전체 적용
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : members.length === 0 ? (
                        <p className="px-6 py-12 text-center text-[14px] text-muted">소속 회원이 없습니다</p>
                    ) : (
                        <table className="w-full text-[14px]">
                            <thead>
                                <tr className="border-b border-border bg-background-secondary">
                                    <th className="px-6 py-3 text-left font-medium text-foreground-secondary">회원명</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">기본가</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">회원 단가</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light">
                                {members.map((m) => {
                                    const edited = priceEdits[m.id] ?? String(defaultPrice);
                                    const hasCustom = Number(edited) !== defaultPrice;

                                    return (
                                        <tr key={m.id} className={`transition-colors hover:bg-background-secondary ${hasCustom ? "bg-primary/[0.02]" : ""}`}>
                                            <td className="px-6 py-3">
                                                <div className="font-medium text-heading">{m.name}</div>
                                                <div className="text-[12px] text-muted">{m.email}</div>
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(defaultPrice)}</td>
                                            <td className="px-4 py-2 text-right">
                                                <input type="number"
                                                    value={edited}
                                                    onChange={(e) => setPriceEdits((prev) => ({ ...prev, [m.id]: e.target.value }))}
                                                    min={salePrice} step="100"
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
                        className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">닫기</button>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "일괄 저장"}
                    </button>
                </div>
            </div>
        </div>
    );
}
