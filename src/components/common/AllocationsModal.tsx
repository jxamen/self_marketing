"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { ParticipationLogModal } from "@/components/common/ParticipationLogModal";

export type MediaAllocation = {
    allocationId: number;
    mediaId: number;
    mediaName: string | null;
    mediaCode: string | null;
    weight: number;
    dailyQuantity: number;
    allocatedQuantity: number;
    consumedQuantity: number;
    remainingQuantity: number;
    unitCost: number;
    totalCost: number;
    startDate: string | null;
    endDate: string | null;
    isActive: number;
};

type Props = {
    orderId: number | string;
    onClose: () => void;
    onChanged?: () => void;
};

type Draft = {
    dailyQuantity: number;
    allocatedQuantity: number;
    unitCost: number;
    startDate: string;
    endDate: string;
    isActive: number;
};

function toDraft(a: MediaAllocation): Draft {
    return {
        dailyQuantity: a.dailyQuantity,
        allocatedQuantity: a.allocatedQuantity,
        unitCost: a.unitCost,
        startDate: a.startDate ?? "",
        endDate: a.endDate ?? "",
        isActive: a.isActive,
    };
}

function isDirty(a: MediaAllocation, d: Draft): boolean {
    return d.dailyQuantity !== a.dailyQuantity
        || d.allocatedQuantity !== a.allocatedQuantity
        || d.unitCost !== a.unitCost
        || d.startDate !== (a.startDate ?? "")
        || d.endDate !== (a.endDate ?? "")
        || d.isActive !== a.isActive;
}

type MediaOption = { id: number; name: string; code: string; status: string };

type OrderSummary = {
    productType: string | null;
    subTypeName: string | null;
    subTypeCode: string | null;
    clientName: string | null;
    quantity: number;
    missionPageId: number | null;
    fieldValues: { fieldKey: string; fieldValue: string }[];
};

export function AllocationsModal({ orderId, onClose, onChanged }: Props) {
    const [rows, setRows] = useState<MediaAllocation[]>([]);
    const [drafts, setDrafts] = useState<Record<number, Draft>>({});
    const [orderInfo, setOrderInfo] = useState<OrderSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [saving, setSaving] = useState(false);
    const [logModal, setLogModal] = useState<null | { endpoint: string; title: string; subtitle?: string }>(null);

    const [allMedia, setAllMedia] = useState<MediaOption[]>([]);
    const [addOpen, setAddOpen] = useState(false);
    const [addMediaId, setAddMediaId] = useState<number | "">("");
    const [addDaily, setAddDaily] = useState<number>(0);
    const [addWeight, setAddWeight] = useState<number>(0);
    const [adding, setAdding] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const [allocRes, mediaRes, orderRes] = await Promise.all([
                apiFetch(`/api/v1/hq/orders/${orderId}/media-summary`),
                apiFetch(`/api/v1/hq/media-sources?perPage=1000&status=active`),
                apiFetch(`/api/v1/hq/orders/${orderId}`),
            ]);
            const json = await allocRes.json() as { data?: MediaAllocation[]; error?: { message: string } };
            if (!allocRes.ok) { setErrorMsg(json.error?.message ?? "로드 실패"); return; }
            const list = json.data ?? [];
            setRows(list);
            setDrafts(Object.fromEntries(list.map((a) => [a.allocationId, toDraft(a)])));

            const mediaJson = await mediaRes.json() as { data?: MediaOption[] };
            setAllMedia(mediaJson.data ?? []);

            const orderJson = await orderRes.json() as { data?: OrderSummary };
            if (orderJson.data) setOrderInfo(orderJson.data);
        } finally { setLoading(false); }
    }, [orderId]);

    useEffect(() => { load(); }, [load]);

    const computeDays = (startDate: string, endDate: string): number => {
        if (!startDate || !endDate) return 1;
        const s = new Date(startDate);
        const e = new Date(endDate);
        const diff = Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
        return Number.isFinite(diff) && diff > 0 ? diff : 1;
    };

    const updateDraft = (id: number, patch: Partial<Draft>) => {
        setDrafts((prev) => {
            const cur = prev[id];
            const next = { ...cur, ...patch };
            // 일 할당 / 기간 변경 시 총 할당 자동 재계산
            if ("dailyQuantity" in patch || "startDate" in patch || "endDate" in patch) {
                const days = computeDays(next.startDate, next.endDate);
                next.allocatedQuantity = next.dailyQuantity * days;
            }
            return { ...prev, [id]: next };
        });
    };

    const dirtyIds = useMemo(() => {
        return rows.filter((a) => {
            const d = drafts[a.allocationId];
            return d && isDirty(a, d);
        }).map((a) => a.allocationId);
    }, [rows, drafts]);

    const resetAll = () => {
        setDrafts(Object.fromEntries(rows.map((a) => [a.allocationId, toDraft(a)])));
        setErrorMsg("");
    };

    const availableMedia = useMemo(() => {
        const usedIds = new Set(rows.map((r) => r.mediaId));
        return allMedia.filter((m) => !usedIds.has(m.id));
    }, [allMedia, rows]);

    const handleAdd = async () => {
        if (!addMediaId) { setErrorMsg("매체를 선택하세요"); return; }
        setAdding(true);
        setErrorMsg("");
        try {
            const res = await apiFetch(`/api/v1/hq/orders/${orderId}/allocations`, {
                method: "POST",
                body: JSON.stringify({
                    mediaId: addMediaId,
                    dailyQuantity: addDaily,
                    weight: addWeight,
                }),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "추가 실패"); return; }
            setSuccessMsg("세부 주문서가 추가되었습니다");
            setTimeout(() => setSuccessMsg(""), 2000);
            setAddOpen(false);
            setAddMediaId(""); setAddDaily(0); setAddWeight(0);
            await load();
            onChanged?.();
        } finally { setAdding(false); }
    };

    const handleDelete = async (allocationId: number, mediaName: string) => {
        if (!confirm(`"${mediaName}" 세부 주문서를 삭제하시겠습니까?\n(이미 참여가 있으면 삭제할 수 없습니다)`)) return;
        setErrorMsg("");
        const res = await apiFetch(`/api/v1/hq/allocations/${allocationId}`, { method: "DELETE" });
        const json = await res.json() as { error?: { message: string } };
        if (!res.ok) { setErrorMsg(json.error?.message ?? "삭제 실패"); return; }
        setSuccessMsg("삭제되었습니다");
        setTimeout(() => setSuccessMsg(""), 2000);
        await load();
        onChanged?.();
    };

    const saveAll = async () => {
        if (dirtyIds.length === 0) return;
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");
        let failMsg = "";
        for (const id of dirtyIds) {
            const d = drafts[id];
            try {
                const res = await apiFetch(`/api/v1/hq/allocations/${id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        dailyQuantity: d.dailyQuantity,
                        allocatedQuantity: d.allocatedQuantity,
                        unitCost: d.unitCost,
                        startDate: d.startDate || null,
                        endDate: d.endDate || null,
                        isActive: d.isActive,
                    }),
                });
                if (!res.ok) {
                    const j = await res.json() as { error?: { message: string } };
                    failMsg = `#${id}: ${j.error?.message ?? "저장 실패"}`;
                    break;
                }
            } catch {
                failMsg = `#${id}: 네트워크 오류`;
                break;
            }
        }
        if (failMsg) {
            setErrorMsg(failMsg);
        } else {
            setSuccessMsg(`${dirtyIds.length}개 세부 주문서 저장됨`);
            setTimeout(() => setSuccessMsg(""), 2500);
        }
        await load();
        onChanged?.();
        setSaving(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="flex max-h-[calc(100vh-4rem)] w-[calc(100%-2rem)] max-w-6xl flex-col overflow-hidden rounded-xl bg-background"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                        <h2 className="text-[16px] font-semibold text-heading">세부 주문서 (매체별 할당)</h2>
                        <p className="mt-0.5 text-[12px] text-muted">주문 #{orderId} · 입력칸을 바로 수정하고 상단 &ldquo;저장&rdquo; 클릭</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setAddOpen(true)} disabled={availableMedia.length === 0}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] hover:bg-background-secondary disabled:opacity-40"
                            title={availableMedia.length === 0 ? "추가 가능한 매체가 없습니다" : "새 매체 추가"}>
                            + 매체 추가
                        </button>
                        <button type="button" onClick={resetAll} disabled={dirtyIds.length === 0}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] hover:bg-background-secondary disabled:opacity-40">
                            되돌리기
                        </button>
                        <button type="button" onClick={saveAll} disabled={saving || dirtyIds.length === 0}
                            className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-40">
                            {saving ? "저장 중..." : `저장${dirtyIds.length > 0 ? ` (${dirtyIds.length})` : ""}`}
                        </button>
                        <button onClick={onClose}
                            className="rounded-lg border border-border px-3 py-1.5 text-[13px] hover:bg-background-secondary">
                            닫기
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto px-5 py-4">
                    {orderInfo && (
                        <OrderSummaryHeader info={orderInfo} />
                    )}
                    {errorMsg && <div className="mb-3 rounded-lg bg-error/10 px-4 py-2.5 text-[13px] text-error">{errorMsg}</div>}
                    {successMsg && <div className="mb-3 rounded-lg bg-success/10 px-4 py-2.5 text-[13px] text-success">{successMsg}</div>}

                    {loading ? (
                        <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : rows.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-border p-10 text-center text-[14px] text-muted">
                            생성된 세부 주문서가 없습니다.
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full min-w-[1100px] text-[14px]">
                                <thead className="border-b border-border bg-background-secondary text-[14px] text-foreground-secondary">
                                    <tr>
                                        <th className="px-3 py-2.5 text-left">매체</th>
                                        <th className="px-3 py-2.5 text-right">가중치</th>
                                        <th className="px-3 py-2.5 text-right">일 할당</th>
                                        <th className="px-3 py-2.5 text-right">총 할당</th>
                                        <th className="px-3 py-2.5 text-right">소진</th>
                                        <th className="px-3 py-2.5 text-left">시작일</th>
                                        <th className="px-3 py-2.5 text-left">종료일</th>
                                        <th className="px-3 py-2.5 text-center">상태</th>
                                        <th className="px-3 py-2.5 text-center">로그</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((a) => {
                                        const d = drafts[a.allocationId] ?? toDraft(a);
                                        const dirty = isDirty(a, d);
                                        const pct = a.allocatedQuantity > 0 ? Math.round((a.consumedQuantity / a.allocatedQuantity) * 100) : 0;
                                        const rowCls = dirty ? "bg-primary/5" : "";
                                        return (
                                            <tr key={a.allocationId} className={`border-b border-border last:border-0 ${rowCls}`}>
                                                <td className="px-3 py-2">
                                                    <div className="font-medium text-heading">{a.mediaName ?? `#${a.mediaId}`}</div>
                                                    {a.mediaCode && <div className="font-mono text-muted" style={{ fontSize: 12 }}>{a.mediaCode}</div>}
                                                </td>
                                                <td className="px-3 py-2 text-right tabular-nums">{a.weight}</td>
                                                <td className="px-3 py-2 text-right">
                                                    <input type="number" min={0} value={d.dailyQuantity}
                                                        onChange={(e) => updateDraft(a.allocationId, { dailyQuantity: Number(e.target.value) })}
                                                        className="w-20 rounded-md border border-border bg-background px-2 py-1 text-right tabular-nums outline-none focus:border-primary" />
                                                </td>
                                                <td className="px-3 py-2 text-right tabular-nums text-foreground" title="일 할당 × 기간(일수) 자동 계산">
                                                    {d.allocatedQuantity.toLocaleString()}
                                                </td>
                                                <td className="px-3 py-2 text-right tabular-nums">
                                                    {a.consumedQuantity.toLocaleString()} <span className="text-muted">({pct}%)</span>
                                                </td>
                                                <td className="px-3 py-2">
                                                    <input type="date" value={d.startDate}
                                                        onChange={(e) => updateDraft(a.allocationId, { startDate: e.target.value })}
                                                        onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                                                        className="cursor-pointer rounded-md border border-border bg-background px-2 py-1 outline-none focus:border-primary" />
                                                </td>
                                                <td className="px-3 py-2">
                                                    <input type="date" value={d.endDate}
                                                        onChange={(e) => updateDraft(a.allocationId, { endDate: e.target.value })}
                                                        onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                                                        className="cursor-pointer rounded-md border border-border bg-background px-2 py-1 outline-none focus:border-primary" />
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    <button type="button"
                                                        onClick={() => updateDraft(a.allocationId, { isActive: d.isActive ? 0 : 1 })}
                                                        className={`rounded-md border px-3 py-1 font-medium transition-colors ${
                                                            d.isActive
                                                                ? "border-success/30 bg-success/10 text-success hover:bg-success/15"
                                                                : "border-border bg-background-secondary text-muted hover:bg-background-secondary"
                                                        }`}>
                                                        {d.isActive ? "활성" : "중지"}
                                                    </button>
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    <div className="flex items-center justify-center gap-1">
                                                        {orderInfo?.missionPageId && a.mediaCode && (
                                                            <a
                                                                href={`/m/${encodeURIComponent(a.mediaCode)}/${orderInfo.missionPageId}?a=${a.allocationId}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                title={`실제 캠페인 랜딩 페이지 (매체 ${a.mediaCode}, allocation ${a.allocationId})`}
                                                                className="rounded-md border border-border px-2 py-1 hover:bg-background-secondary"
                                                                style={{ fontSize: 13 }}
                                                            >
                                                                랜딩
                                                            </a>
                                                        )}
                                                        <button onClick={() => setLogModal({
                                                            endpoint: `/api/v1/hq/allocations/${a.allocationId}/participations`,
                                                            title: `참여 로그 — ${a.mediaName ?? `매체 #${a.mediaId}`}`,
                                                            subtitle: `주문 #${orderId} · allocation #${a.allocationId}`,
                                                        })}
                                                            className="rounded-md border border-border px-2 py-1 hover:bg-background-secondary" style={{ fontSize: 13 }}>
                                                            로그
                                                        </button>
                                                        <button onClick={() => handleDelete(a.allocationId, a.mediaName ?? `매체 #${a.mediaId}`)}
                                                            className="rounded-md border border-error/30 px-2 py-1 text-error hover:bg-error/10" style={{ fontSize: 13 }}>
                                                            삭제
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {logModal && (
                <ParticipationLogModal
                    endpoint={logModal.endpoint}
                    title={logModal.title}
                    subtitle={logModal.subtitle}
                    onClose={() => setLogModal(null)}
                />
            )}

            {addOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => !adding && setAddOpen(false)}>
                    <div className="w-[calc(100%-2rem)] max-w-md rounded-xl bg-background p-5" onClick={(e) => e.stopPropagation()}>
                        <h3 className="mb-4 text-[15px] font-semibold text-heading">세부 주문서 추가</h3>
                        <div className="space-y-3">
                            <div>
                                <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">매체 *</label>
                                <select value={addMediaId} onChange={(e) => setAddMediaId(e.target.value ? Number(e.target.value) : "")}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                                    <option value="">선택...</option>
                                    {availableMedia.map((m) => (
                                        <option key={m.id} value={m.id}>{m.name} ({m.code})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">일 할당 *</label>
                                    <input type="number" min={0} value={addDaily}
                                        onChange={(e) => setAddDaily(Number(e.target.value))}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] tabular-nums outline-none focus:border-primary" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">가중치</label>
                                    <input type="number" min={0} max={100} value={addWeight}
                                        onChange={(e) => setAddWeight(Number(e.target.value))}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] tabular-nums outline-none focus:border-primary" />
                                </div>
                            </div>
                            <p className="text-[11.5px] text-muted">시작/종료일, 단가는 주문의 기간/매체 단가 기본값이 자동 적용됩니다.</p>
                        </div>
                        <div className="mt-5 flex justify-end gap-2">
                            <button onClick={() => setAddOpen(false)} disabled={adding}
                                className="rounded-lg border border-border px-3 py-1.5 text-[13px] hover:bg-background-secondary">
                                취소
                            </button>
                            <button onClick={handleAdd} disabled={adding || !addMediaId || addDaily < 0}
                                className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {adding ? "추가 중..." : "추가"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function OrderSummaryHeader({ info }: { info: OrderSummary }) {
    const fv = new Map(info.fieldValues.map((f) => [f.fieldKey, f.fieldValue]));
    const keyword = fv.get("keyword") ?? fv.get("search_keyword") ?? fv.get("place_name") ?? "-";
    const dailyQtyRaw = fv.get("daily_qty");
    const dailyQty = dailyQtyRaw ? Number(dailyQtyRaw) : 0;
    const startDate = fv.get("start_date") ?? "";
    const endDate = fv.get("end_date") ?? "";

    // 총수량 ÷ 일수량 = 목표 일수 (총수량 달성에 필요한 일수)
    const targetDays = dailyQty > 0 ? Math.ceil(info.quantity / dailyQty) : 0;

    const dailyText = dailyQty > 0
        ? `${dailyQty.toLocaleString()}${targetDays > 0 ? ` / ${targetDays}일` : ""}`
        : "-";

    const mmdd = (iso: string) => iso ? iso.slice(5) : "?";
    const periodText = startDate || endDate ? `${mmdd(startDate)} - ${mmdd(endDate)}` : "-";

    const items: { label: string; value: string }[] = [
        { label: "상품 유형", value: info.productType ?? "-" },
        { label: "세부유형", value: info.subTypeName ?? info.subTypeCode ?? "-" },
        { label: "광고주", value: info.clientName ?? "-" },
        { label: "키워드", value: keyword },
        { label: "일수량", value: dailyText },
        { label: "총수량", value: info.quantity.toLocaleString() },
        { label: "기간", value: periodText },
    ];

    return (
        <div className="mb-4 rounded-lg border border-border bg-background-secondary/40 px-4 py-3">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 lg:grid-cols-7">
                {items.map((it) => (
                    <div key={it.label}>
                        <div className="text-[11px] font-medium text-muted">{it.label}</div>
                        <div className="mt-0.5 truncate text-[13px] text-heading" title={it.value}>{it.value}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function useAllocationsModal() {
    const [orderId, setOrderId] = useState<number | string | null>(null);
    return {
        orderId,
        openAllocations: (id: number | string) => setOrderId(id),
        closeAllocations: () => setOrderId(null),
    };
}
