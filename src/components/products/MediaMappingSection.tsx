"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Media = { id: number; name: string; code: string; status: string };

type Mapping = {
    mediaId: number;
    weight: number;
    isActive: number;
};

type Props = { productId: number };

export function MediaMappingSection({ productId }: Props) {
    const [mediaList, setMediaList] = useState<Media[]>([]);
    const [mappings, setMappings] = useState<Map<number, Mapping>>(new Map());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [mediaRes, mapRes] = await Promise.all([
                apiFetch(`/api/v1/hq/media-sources?perPage=1000`),
                apiFetch(`/api/v1/hq/products/${productId}/media-mappings`),
            ]);
            const mediaJson = await mediaRes.json() as { data?: Media[] };
            const mapJson = await mapRes.json() as { data?: Mapping[] };

            const list = mediaJson.data ?? [];
            setMediaList(list);

            const map = new Map<number, Mapping>();
            for (const m of mapJson.data ?? []) {
                map.set(m.mediaId, { mediaId: m.mediaId, weight: m.weight, isActive: m.isActive });
            }
            setMappings(map);
        } catch { /* ignore */ }
        finally { setLoading(false); }
    }, [productId]);

    useEffect(() => { load(); }, [load]);

    const toggleActive = (mediaId: number) => {
        setMappings((prev) => {
            const next = new Map(prev);
            const existing = next.get(mediaId);
            if (existing) {
                next.set(mediaId, { ...existing, isActive: existing.isActive ? 0 : 1 });
            } else {
                next.set(mediaId, { mediaId, weight: 0, isActive: 1 });
            }
            return next;
        });
        setMsg(null);
    };

    const changeWeight = (mediaId: number, weight: number) => {
        setMappings((prev) => {
            const next = new Map(prev);
            const existing = next.get(mediaId) ?? { mediaId, weight: 0, isActive: 1 };
            next.set(mediaId, { ...existing, weight: Math.max(0, Math.min(100, weight)) });
            return next;
        });
        setMsg(null);
    };

    const totalActiveWeight = Array.from(mappings.values())
        .filter((m) => m.isActive === 1)
        .reduce((s, m) => s + m.weight, 0);

    const activeCount = Array.from(mappings.values()).filter((m) => m.isActive === 1).length;

    const handleSave = async () => {
        setMsg(null);
        if (activeCount > 0 && totalActiveWeight !== 100) {
            setMsg({ type: "error", text: `활성 매체 가중치 합계가 100이어야 합니다 (현재 ${totalActiveWeight})` });
            return;
        }
        setSaving(true);
        try {
            const payload = {
                mappings: Array.from(mappings.values()).filter((m) => m.isActive === 1 || m.weight > 0),
            };
            const res = await apiFetch(`/api/v1/hq/products/${productId}/media-mappings`, {
                method: "PUT",
                body: JSON.stringify(payload),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) { setMsg({ type: "error", text: json.error?.message ?? "저장 실패" }); return; }
            setMsg({ type: "success", text: "노출 매체가 저장되었습니다" });
            setTimeout(() => setMsg(null), 3000);
            load();
        } catch { setMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setSaving(false); }
    };

    if (loading) {
        return <p className="py-8 text-center text-[14px] text-muted">로딩 중...</p>;
    }

    return (
        <section className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[16px] font-medium text-heading">노출 매체</h2>
                    <p className="mt-0.5 text-[13px] text-muted">가중치(%) 기준 분배. 활성 매체의 합계는 100 이어야 합니다.</p>
                </div>
                <button onClick={handleSave} disabled={saving}
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "매체 매핑 저장"}
                </button>
            </div>

            {msg && (
                <div className={`border-b border-border px-5 py-2.5 text-[13px] ${
                    msg.type === "success" ? "bg-success/5 text-success" : "bg-error/5 text-error"
                }`}>{msg.text}</div>
            )}

            <div className="flex items-center justify-between border-b border-border bg-background-secondary px-5 py-2.5 text-[13px]">
                <span className="text-foreground-secondary">활성 매체 {activeCount}개</span>
                <span className={`font-semibold tabular-nums ${activeCount === 0 ? "text-muted" : totalActiveWeight === 100 ? "text-success" : "text-error"}`}>
                    합계 {totalActiveWeight} / 100
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">활성</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">매체</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">매체 상태</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">가중치 (%)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {mediaList.length === 0 ? (
                            <tr><td colSpan={4} className="px-5 py-10 text-center text-muted">등록된 매체가 없습니다</td></tr>
                        ) : mediaList.map((m) => {
                            const mapping = mappings.get(m.id);
                            const isActive = mapping?.isActive === 1;
                            const weight = mapping?.weight ?? 0;
                            return (
                                <tr key={m.id} className={`transition-colors hover:bg-background-secondary ${isActive ? "bg-primary/[0.02]" : ""}`}>
                                    <td className="px-5 py-3">
                                        <button onClick={() => toggleActive(m.id)}
                                            className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${
                                                isActive ? "bg-success/10 text-success hover:bg-success/20" : "bg-muted/10 text-muted hover:bg-muted/20"
                                            }`}>
                                            {isActive ? "ON" : "OFF"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-heading">{m.name}</div>
                                        <div className="text-[12px] text-muted">{m.code}</div>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`text-[13px] ${m.status === "active" ? "text-success" : "text-muted"}`}>
                                            {m.status === "active" ? "활성" : m.status === "suspended" ? "정지" : "비활성"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <input type="number" value={weight}
                                            onChange={(e) => changeWeight(m.id, Number(e.target.value))}
                                            disabled={!isActive}
                                            min={0} max={100} step={1}
                                            className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary disabled:bg-background-secondary disabled:text-muted" />
                                        <span className="ml-1 text-[13px] text-muted">%</span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
