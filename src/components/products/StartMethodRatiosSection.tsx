"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Method = {
    id: number;
    code: string;
    label: string;
    description: string | null;
    isActive: number;
};

type Ratio = { methodCode: string; weight: number };

type Props = { productId: number };

export function StartMethodRatiosSection({ productId }: Props) {
    const [methods, setMethods] = useState<Method[]>([]);
    const [ratios, setRatios] = useState<Ratio[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [methodsRes, productRes] = await Promise.all([
                apiFetch(`/api/v1/hq/mission-entry-methods?activeOnly=1`),
                apiFetch(`/api/v1/hq/products/${productId}`),
            ]);
            const methodsJson = await methodsRes.json() as { data?: Method[] };
            const productJson = await productRes.json() as { data?: { startMethodRatios: string | null } };
            setMethods(methodsJson.data ?? []);
            const raw = productJson.data?.startMethodRatios;
            if (raw) {
                try { setRatios(JSON.parse(raw) as Ratio[]); } catch { setRatios([]); }
            } else {
                setRatios([]);
            }
        } finally { setLoading(false); }
    }, [productId]);

    useEffect(() => { load(); }, [load]);

    const isChecked = (code: string) => ratios.some((r) => r.methodCode === code);
    const weightOf = (code: string) => ratios.find((r) => r.methodCode === code)?.weight ?? 0;

    const toggleMethod = (code: string) => {
        setRatios((prev) => {
            if (prev.some((r) => r.methodCode === code)) {
                return prev.filter((r) => r.methodCode !== code);
            }
            return [...prev, { methodCode: code, weight: 0 }];
        });
    };

    const setWeight = (code: string, weight: number) => {
        setRatios((prev) => prev.map((r) => r.methodCode === code ? { ...r, weight } : r));
    };

    const distributeEvenly = () => {
        if (ratios.length === 0) return;
        const base = Math.floor(100 / ratios.length);
        const remainder = 100 - base * ratios.length;
        setRatios((prev) => prev.map((r, i) => ({ ...r, weight: base + (i < remainder ? 1 : 0) })));
    };

    const sum = ratios.reduce((a, r) => a + r.weight, 0);
    const isEmpty = ratios.length === 0;
    const isValid = isEmpty || sum === 100;

    const handleSave = async () => {
        setMsg(null);
        if (!isValid) {
            setMsg({ type: "error", text: `가중치 합계가 100이어야 합니다 (현재 ${sum})` });
            return;
        }
        setSaving(true);
        try {
            const res = await apiFetch(`/api/v1/hq/products/${productId}`, {
                method: "PATCH",
                body: JSON.stringify({ startMethodRatios: isEmpty ? null : ratios }),
            });
            if (!res.ok) {
                const j = await res.json() as { error?: { message: string } };
                setMsg({ type: "error", text: j.error?.message ?? "저장 실패" });
                return;
            }
            setMsg({ type: "success", text: "저장되었습니다" });
            setTimeout(() => setMsg(null), 2500);
        } finally { setSaving(false); }
    };

    if (loading) return <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>;

    return (
        <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background-secondary p-4 text-[12.5px] text-foreground-secondary">
                <p>
                    &ldquo;미션 시작하기&rdquo; 클릭 시 아래 활성화된 방식 중 <strong className="text-foreground">가중치 기반 랜덤</strong>으로 하나가 열립니다.
                </p>
                <p className="mt-1">선택된 방식이 없으면 기본값(네이버앱 랜덤 검색)으로 동작합니다. 가중치 합은 <strong>100</strong> 이어야 합니다.</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-background">
                <table className="w-full min-w-[600px]">
                    <thead className="border-b border-border bg-background-secondary text-[12px] text-foreground-secondary">
                        <tr>
                            <th className="w-12 px-4 py-2.5 text-left">사용</th>
                            <th className="px-4 py-2.5 text-left">방식</th>
                            <th className="px-4 py-2.5 text-left">설명</th>
                            <th className="w-32 px-4 py-2.5 text-right">가중치 (%)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {methods.map((m) => {
                            const checked = isChecked(m.code);
                            return (
                                <tr key={m.id} className="border-b border-border last:border-b-0">
                                    <td className="px-4 py-2.5">
                                        <input type="checkbox" checked={checked}
                                            onChange={() => toggleMethod(m.code)}
                                            className="h-4 w-4 accent-primary" />
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="text-[13.5px] font-medium text-foreground">{m.label}</div>
                                        <div className="text-[11px] font-mono text-muted">{m.code}</div>
                                    </td>
                                    <td className="px-4 py-2.5 text-[12px] text-muted">{m.description ?? "—"}</td>
                                    <td className="px-4 py-2.5 text-right">
                                        <input type="number" min={0} max={100} disabled={!checked}
                                            value={weightOf(m.code)}
                                            onChange={(e) => setWeight(m.code, Number(e.target.value))}
                                            className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-right text-[13px] tabular-nums outline-none focus:border-primary disabled:opacity-40" />
                                    </td>
                                </tr>
                            );
                        })}
                        {methods.length === 0 && (
                            <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-muted">활성화된 엔트리 방식이 없습니다. <a href="/mission-entry-methods" className="text-primary hover:underline">관리 페이지</a></td></tr>
                        )}
                    </tbody>
                    <tfoot className="border-t border-border bg-background-secondary text-[12.5px]">
                        <tr>
                            <td colSpan={3} className="px-4 py-2.5 text-right font-medium text-foreground-secondary">합계</td>
                            <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${isValid ? "text-foreground" : "text-error"}`}>
                                {sum} {isEmpty ? "(기본값 사용)" : sum === 100 ? "✓" : "/ 100"}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div className="flex items-center justify-between">
                <button type="button" onClick={distributeEvenly} disabled={ratios.length === 0}
                    className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] hover:bg-background-secondary disabled:opacity-50">
                    선택된 방식에 균등 분배
                </button>
                <div className="flex items-center gap-3">
                    {msg && <span className={`text-[13px] ${msg.type === "error" ? "text-error" : "text-success"}`}>{msg.text}</span>}
                    <button onClick={handleSave} disabled={saving || !isValid}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
            </div>
        </div>
    );
}
