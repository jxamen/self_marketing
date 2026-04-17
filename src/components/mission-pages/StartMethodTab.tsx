"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

export type StartMethodRatio = {
    methodCode: string;
    weight: number;
    fallbackUrl?: string | null;
};

type Method = {
    id: number;
    code: string;
    label: string;
    description: string | null;
    fallbackUrlTemplate: string;
    schemeTemplate: string | null;
    isActive: number;
};

type Props = {
    value: StartMethodRatio[];
    onChange: (next: StartMethodRatio[]) => void;
};

export function StartMethodTab({ value, onChange }: Props) {
    const [methods, setMethods] = useState<Method[]>([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/api/v1/hq/mission-entry-methods?activeOnly=1`);
            const json = await res.json() as { data?: Method[] };
            setMethods(json.data ?? []);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const isChecked = (code: string) => value.some((r) => r.methodCode === code);
    const weightOf = (code: string) => value.find((r) => r.methodCode === code)?.weight ?? 0;
    const fallbackOf = (code: string) => value.find((r) => r.methodCode === code)?.fallbackUrl ?? "";

    const toggleMethod = (code: string) => {
        if (isChecked(code)) {
            onChange(value.filter((r) => r.methodCode !== code));
        } else {
            onChange([...value, { methodCode: code, weight: 0 }]);
        }
    };

    const setWeight = (code: string, weight: number) => {
        onChange(value.map((r) => r.methodCode === code ? { ...r, weight } : r));
    };

    const setFallback = (code: string, url: string) => {
        onChange(value.map((r) => r.methodCode === code ? { ...r, fallbackUrl: url.trim() || null } : r));
    };

    const distributeEvenly = () => {
        if (value.length === 0) return;
        const base = Math.floor(100 / value.length);
        const remainder = 100 - base * value.length;
        onChange(value.map((r, i) => ({ ...r, weight: base + (i < remainder ? 1 : 0) })));
    };

    const sum = value.reduce((a, r) => a + r.weight, 0);
    const isEmpty = value.length === 0;
    const isValid = isEmpty || sum === 100;

    if (loading) return <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>;

    return (
        <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background-secondary p-4 text-[12.5px] text-foreground-secondary">
                <p>
                    이 미션 페이지에서 <strong className="text-foreground">&quot;미션 시작하기&quot;</strong> 클릭 시 아래 활성화된 방식 중 가중치 기반 랜덤으로 하나가 열립니다.
                </p>
                <p className="mt-1">
                    <strong>Fallback URL</strong> 은 앱 스킴 실패 시 열리는 웹 URL. 비워두면 카탈로그 기본값을 사용합니다. 가중치 합은 <strong>100</strong> 이어야 합니다.
                </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-background">
                <table className="w-full min-w-[720px]">
                    <thead className="border-b border-border bg-background-secondary text-[12px] text-foreground-secondary">
                        <tr>
                            <th className="w-12 px-4 py-2.5 text-left">사용</th>
                            <th className="px-4 py-2.5 text-left">방식</th>
                            <th className="w-28 px-4 py-2.5 text-right">가중치 (%)</th>
                            <th className="px-4 py-2.5 text-left">Fallback URL (오버라이드)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {methods.map((m) => {
                            const checked = isChecked(m.code);
                            return (
                                <tr key={m.id} className="border-b border-border last:border-b-0 align-top">
                                    <td className="px-4 py-3">
                                        <input type="checkbox" checked={checked}
                                            onChange={() => toggleMethod(m.code)}
                                            className="mt-1 h-4 w-4 accent-primary" />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-[13.5px] font-medium text-foreground">{m.label}</div>
                                        <div className="mt-0.5 text-[11px] font-mono text-muted">{m.code}</div>
                                        {m.description && <div className="mt-1 text-[12px] text-muted">{m.description}</div>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <input type="number" min={0} max={100} disabled={!checked}
                                            value={checked ? weightOf(m.code) : 0}
                                            onChange={(e) => setWeight(m.code, Number(e.target.value))}
                                            className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-right text-[13px] tabular-nums outline-none focus:border-primary disabled:opacity-40" />
                                    </td>
                                    <td className="px-4 py-3">
                                        <input type="text" disabled={!checked}
                                            value={checked ? fallbackOf(m.code) : ""}
                                            onChange={(e) => setFallback(m.code, e.target.value)}
                                            placeholder={m.fallbackUrlTemplate}
                                            className="w-full rounded-lg border border-border bg-background px-2 py-1 font-mono text-[12px] outline-none focus:border-primary disabled:opacity-40" />
                                        {checked && !fallbackOf(m.code) && (
                                            <div className="mt-1 text-[11px] text-muted">기본값: <span className="font-mono">{m.fallbackUrlTemplate}</span></div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {methods.length === 0 && (
                            <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-muted">
                                활성화된 엔트리 방식이 없습니다. <a href="/mission-entry-methods" className="text-primary hover:underline">카탈로그 관리</a>
                            </td></tr>
                        )}
                    </tbody>
                    <tfoot className="border-t border-border bg-background-secondary text-[12.5px]">
                        <tr>
                            <td colSpan={2} className="px-4 py-2.5 text-right font-medium text-foreground-secondary">합계</td>
                            <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${isValid ? "text-foreground" : "text-error"}`}>
                                {sum} {isEmpty ? "(기본값 사용)" : sum === 100 ? "✓" : "/ 100"}
                            </td>
                            <td className="px-4 py-2.5" />
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div className="flex items-center justify-between">
                <button type="button" onClick={distributeEvenly} disabled={value.length === 0}
                    className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] hover:bg-background-secondary disabled:opacity-50">
                    선택된 방식에 균등 분배
                </button>
                {!isValid && <span className="text-[12px] text-error">가중치 합이 100 이 아닙니다 (현재 {sum})</span>}
            </div>
        </div>
    );
}
