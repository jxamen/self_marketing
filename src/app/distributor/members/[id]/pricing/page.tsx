"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type PricingRow = {
    productId: number;
    productTitle: string;
    productType: string;
    productTypeName: string | null;
    subTypeCode: string | null;
    subTypeName: string | null;
    salePrice: number;
    retailPrice: number | null;
    customPrice: number | null;
};

type PType = { code: string; name: string };
type SubType = { code: string; name: string; productType: string };

export default function ClientPricingPage() {
    const { id } = useParams<{ id: string }>();
    const [rows, setRows] = useState<PricingRow[]>([]);
    const [pTypes, setPTypes] = useState<PType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);
    const [loading, setLoading] = useState(true);
    const [clientName, setClientName] = useState("");
    const [edits, setEdits] = useState<Record<number, string>>({});
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState({ type: "", text: "" });
    const [filter, setFilter] = useState({ productType: "", subTypeCode: "" });

    useEffect(() => {
        (async () => {
            try {
                const [mRes, pRes] = await Promise.all([
                    apiFetch(`/api/v1/distributor/members`),
                    apiFetch(`/api/v1/distributor/client-prices?clientId=${id}`),
                ]);
                const mJson = await mRes.json() as { data?: { id: number; name: string }[] };
                const pJson = await pRes.json() as { data?: PricingRow[] };

                const member = mJson.data?.find((m) => m.id === Number(id));
                if (member) setClientName(member.name);

                if (pJson.data) {
                    setRows(pJson.data);
                    // 상품 데이터에서 유형/세부유형 추출
                    const typeMap = new Map<string, string>();
                    const stMap = new Map<string, SubType>();
                    for (const r of pJson.data) {
                        if (!typeMap.has(r.productType)) typeMap.set(r.productType, r.productTypeName ?? r.productType);
                        if (r.subTypeCode) stMap.set(r.subTypeCode, { code: r.subTypeCode, name: r.subTypeName ?? r.subTypeCode, productType: r.productType });
                    }
                    setPTypes(Array.from(typeMap.entries()).map(([code, name]) => ({ code, name })));
                    setSubTypes(Array.from(stMap.values()));
                    const e: Record<number, string> = {};
                    for (const r of pJson.data) {
                        if (r.customPrice != null) e[r.productId] = String(r.customPrice);
                    }
                    setEdits(e);
                }
            } catch { /* */ }
            finally { setLoading(false); }
        })();
    }, [id]);

    const handleBulkSave = async () => {
        const toSave = Object.entries(edits)
            .filter(([, v]) => v && Number(v) > 0)
            .map(([pid, v]) => ({ productId: Number(pid), customPrice: Number(v) }));

        if (toSave.length === 0) { setMsg({ type: "error", text: "저장할 단가가 없습니다" }); return; }

        setSaving(true);
        setMsg({ type: "", text: "" });
        let ok = 0;
        let lastError = "";
        for (const item of toSave) {
            try {
                const res = await apiFetch("/api/v1/distributor/client-prices", {
                    method: "PUT",
                    body: JSON.stringify({ clientId: Number(id), ...item }),
                });
                if (res.ok) ok++;
                else {
                    const json = await res.json() as { error?: { message: string } };
                    lastError = json.error?.message ?? "저장 실패";
                }
            } catch { lastError = "네트워크 오류"; }
        }
        if (ok > 0) setMsg({ type: "success", text: `${ok}개 상품 단가가 저장되었습니다` });
        if (lastError) setMsg({ type: "error", text: lastError });
        setSaving(false);
        setTimeout(() => setMsg({ type: "", text: "" }), 3000);
    };

    const filteredRows = useMemo(() => {
        return rows.filter((r) => {
            if (filter.productType && r.productType !== filter.productType) return false;
            if (filter.subTypeCode && r.subTypeCode !== filter.subTypeCode) return false;
            return true;
        });
    }, [rows, filter]);

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";

    if (loading) {
        return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <Link href="/distributor/members" className="text-[14px] text-primary hover:underline">&larr; 회원 목록</Link>
                <h1 className="mt-2 text-2xl text-heading">{clientName || `회원 #${id}`} — 단가 설정</h1>
            </div>

            {msg.text && (
                <div className={`mb-4 rounded-lg px-4 py-3 text-[14px] ${msg.type === "error" ? "bg-error/10 text-error" : "bg-success/10 text-success"}`}>{msg.text}</div>
            )}

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filter.productType}
                    onChange={(e) => setFilter({ productType: e.target.value, subTypeCode: "" })}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상품 유형</option>
                    {pTypes.map((pt) => <option key={pt.code} value={pt.code}>{pt.name}</option>)}
                </select>
                <select value={filter.subTypeCode}
                    onChange={(e) => setFilter((p) => ({ ...p, subTypeCode: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 세부 유형</option>
                    {subTypes.filter((st) => !filter.productType || st.productType === filter.productType)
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
                    <table className="w-full text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">유형</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총판 매입가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">총판 판매가</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">회원 단가</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {filteredRows.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted">설정 가능한 상품이 없습니다</td></tr>
                            ) : filteredRows.map((r) => {
                                const ptName = pTypes.find((p) => p.code === r.productType)?.name ?? r.productType;
                                return (
                                    <tr key={r.productId} className={`transition-colors hover:bg-background-secondary ${edits[r.productId] ? "bg-primary/[0.02]" : ""}`}>
                                        <td className="px-5 py-3 tabular-nums text-muted">{r.productId}</td>
                                        <td className="px-4 py-3 font-medium text-heading">{r.productTitle}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-md bg-background-secondary px-2 py-0.5 text-[13px]">{ptName}</span>
                                            {r.subTypeName && <span className="ml-1.5 text-[13px] text-muted">{r.subTypeName}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatAmount(r.salePrice)}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{r.retailPrice ? formatAmount(r.retailPrice) : "-"}</td>
                                        <td className="px-4 py-2 text-right">
                                            <input type="number"
                                                value={edits[r.productId] ?? ""}
                                                onChange={(e) => setEdits((p) => ({ ...p, [r.productId]: e.target.value }))}
                                                placeholder={r.retailPrice ? String(r.retailPrice) : String(r.salePrice)}
                                                min={r.salePrice} step="100"
                                                className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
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
