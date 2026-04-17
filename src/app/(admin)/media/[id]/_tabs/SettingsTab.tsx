"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import type { SortMethod } from "@/lib/validators/media.validator";
import type { ProductSetting, ProductType, SettingRow, SubType, TabMsg } from "../_types";

type Props = {
    mediaId: number;
    subTypes: SubType[];
    pTypes: ProductType[];
    initialSettings: ProductSetting[];
};

const SORT_OPTIONS = [
    { value: "sequential", label: "순서대로" },
    { value: "random", label: "랜덤" },
    { value: "place_sort", label: "플레이스 정렬" },
    { value: "least_participation", label: "일참여 작은 순" },
];

const isRewardType = (code: string) => code === "REWARD";

function settingsToRows(settings: ProductSetting[]): SettingRow[] {
    return settings.map((s) => ({
        subTypeCode: s.subTypeCode,
        productTypeCode: s.productTypeCode,
        apiEnabled: s.apiEnabled,
        sortMethod: s.sortMethod,
        dailyMaxParticipation: String(s.dailyMaxParticipation),
        rejoinLimitDays: String(s.rejoinLimitDays),
        unitPrice: String(s.unitPrice),
    }));
}

export function SettingsTab({ mediaId, subTypes, pTypes, initialSettings }: Props) {
    const [rows, setRows] = useState<SettingRow[]>(() => settingsToRows(initialSettings));
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<TabMsg>(null);
    const [pickerOpen, setPickerOpen] = useState(false);

    useEffect(() => { setRows(settingsToRows(initialSettings)); }, [initialSettings]);

    const usedCodes = new Set(rows.map((r) => r.subTypeCode));
    const available = subTypes.filter((st) => !usedCodes.has(st.code) && st.isActive === 1);
    const availableByType = pTypes.map((pt) => ({
        type: pt,
        subs: available.filter((s) => s.productType === pt.code),
    })).filter((g) => g.subs.length > 0);

    const ptName = (code: string) => pTypes.find((p) => p.code === code)?.name ?? code;
    const stName = (code: string) => subTypes.find((s) => s.code === code)?.name ?? code;

    const handleAddRow = (subTypeCode: string) => {
        const st = subTypes.find((s) => s.code === subTypeCode);
        if (!st || rows.some((r) => r.subTypeCode === subTypeCode)) return;
        setRows((prev) => [...prev, {
            subTypeCode: st.code,
            productTypeCode: st.productType,
            apiEnabled: 1,
            sortMethod: "sequential",
            dailyMaxParticipation: "5",
            rejoinLimitDays: "1",
            unitPrice: "",
        }]);
        setMsg(null);
    };

    const handleRemoveRow = (subTypeCode: string) => {
        setRows((prev) => prev.filter((r) => r.subTypeCode !== subTypeCode));
        setMsg(null);
    };

    const handleRowChange = <K extends keyof SettingRow>(subTypeCode: string, field: K, value: SettingRow[K]) => {
        setRows((prev) => prev.map((r) => r.subTypeCode === subTypeCode ? { ...r, [field]: value } : r));
    };

    const handleSave = async () => {
        setSaving(true);
        setMsg(null);

        const invalidRow = rows.find((r) => !r.unitPrice || Number(r.unitPrice) <= 0);
        if (invalidRow) {
            setMsg({ type: "error", text: `'${stName(invalidRow.subTypeCode)}'의 단가를 입력해주세요` });
            setSaving(false);
            return;
        }

        const toSave = rows.map((r) => ({
            subTypeCode: r.subTypeCode,
            productTypeCode: r.productTypeCode,
            apiEnabled: r.apiEnabled,
            sortMethod: r.sortMethod,
            dailyMaxParticipation: Number(r.dailyMaxParticipation),
            rejoinLimitDays: Number(r.rejoinLimitDays),
            unitPrice: Number(r.unitPrice),
        }));

        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/product-settings`, {
                method: "PUT",
                body: JSON.stringify({ settings: toSave }),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) { setMsg({ type: "error", text: json.error?.message ?? "저장 실패" }); return; }
            setMsg({ type: "success", text: `${toSave.length}개 세부유형 설정이 저장되었습니다` });
            setTimeout(() => setMsg(null), 3000);
        } catch { setMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setSaving(false); }
    };

    return (
        <section className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[16px] font-medium text-heading">세부유형별 단가·설정</h2>
                    <p className="mt-0.5 text-[13px] text-muted">매체에서 지원하는 세부유형만 추가하세요. 리워드는 정렬/참여 제한까지 설정 가능.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <button onClick={() => setPickerOpen((v) => !v)} disabled={available.length === 0}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary disabled:opacity-40">
                            + 세부유형 추가
                        </button>
                        {pickerOpen && available.length > 0 && (
                            <div className="absolute right-0 top-full z-20 mt-1 max-h-96 w-72 overflow-y-auto rounded-lg border border-border bg-background shadow-xl">
                                {availableByType.map((g) => (
                                    <div key={g.type.code} className="py-1">
                                        <div className="px-3 py-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted">{g.type.name}</div>
                                        {g.subs.map((st) => (
                                            <button key={st.code} onClick={() => { handleAddRow(st.code); setPickerOpen(false); }}
                                                className="block w-full px-3 py-1.5 text-left text-[14px] text-foreground hover:bg-background-secondary">
                                                {st.name} <span className="text-[12px] text-muted">({st.code})</span>
                                            </button>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "일괄 저장"}
                    </button>
                </div>
            </div>
            {msg && (
                <div className={`border-b border-border px-5 py-2.5 text-[13px] ${
                    msg.type === "success" ? "bg-success/5 text-success" : "bg-error/5 text-error"
                }`}>{msg.text}</div>
            )}

            <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">세부유형</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">API</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">정렬</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">일최대 참여</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">재참여 제한</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">단가 (원)</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">삭제</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {rows.length === 0 ? (
                            <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">&quot;+ 세부유형 추가&quot; 버튼으로 시작하세요</td></tr>
                        ) : rows.map((r) => {
                            const reward = isRewardType(r.productTypeCode);
                            return (
                                <tr key={r.subTypeCode} className="transition-colors hover:bg-background-secondary">
                                    <td className="px-5 py-3">
                                        <div className="font-medium text-heading">{stName(r.subTypeCode)}</div>
                                        <div className="text-[12px] text-muted">{ptName(r.productTypeCode)} · {r.subTypeCode}</div>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => handleRowChange(r.subTypeCode, "apiEnabled", r.apiEnabled ? 0 : 1)}
                                            className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${r.apiEnabled ? "bg-success/10 text-success hover:bg-success/20" : "bg-muted/10 text-muted hover:bg-muted/20"}`}>
                                            {r.apiEnabled ? "ON" : "OFF"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <select value={r.sortMethod} onChange={(ev) => handleRowChange(r.subTypeCode, "sortMethod", ev.target.value as SortMethod)}
                                                className="rounded-lg border border-border bg-background px-2 py-1.5 text-[14px] text-foreground outline-none focus:border-primary">
                                                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                            </select>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <>
                                                <input type="number" value={r.dailyMaxParticipation}
                                                    onChange={(ev) => handleRowChange(r.subTypeCode, "dailyMaxParticipation", ev.target.value)}
                                                    className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-[14px] tabular-nums text-foreground outline-none focus:border-primary" min={1} />
                                                <span className="ml-1 text-[13px] text-muted">회</span>
                                            </>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <>
                                                <input type="number" value={r.rejoinLimitDays}
                                                    onChange={(ev) => handleRowChange(r.subTypeCode, "rejoinLimitDays", ev.target.value)}
                                                    className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-[14px] tabular-nums text-foreground outline-none focus:border-primary" min={0} />
                                                <span className="ml-1 text-[13px] text-muted">일</span>
                                            </>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-right">
                                        <input type="number" value={r.unitPrice}
                                            onChange={(ev) => handleRowChange(r.subTypeCode, "unitPrice", ev.target.value)}
                                            placeholder="0" min={0} step={1}
                                            className="w-24 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                                        <span className="ml-1 text-[13px] text-muted">원</span>
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        <button onClick={() => handleRemoveRow(r.subTypeCode)}
                                            className="rounded-md p-1.5 text-error hover:bg-error/10">삭제</button>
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
