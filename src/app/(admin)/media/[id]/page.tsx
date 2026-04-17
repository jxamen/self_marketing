"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { MediaPayloadFieldBuilder } from "@/components/media/MediaPayloadFieldBuilder";
import { MediaMissionFieldBuilder } from "@/components/media/MediaMissionFieldBuilder";
import { UserSearchSelect } from "@/components/common/UserSearchSelect";

type MediaSource = {
    id: number;
    name: string;
    code: string;
    adapterType: string;
    apiEndpoint: string | null;
    apiKey: string | null;
    apiSecret: string | null;
    webhookUrl: string | null;
    hmacSecret: string | null;
    offerwall: number;
    fetchInterval: number;
    operationMode: string;
    allowedIps: string | null;
    managerUserId: number | null;
    status: string;
};


type ProductType = { code: string; name: string };

type ProductSetting = {
    id: number;
    mediaId: number;
    subTypeCode: string;
    productTypeCode: string;
    apiEnabled: number;
    sortMethod: string;
    dailyMaxParticipation: number;
    rejoinLimitDays: number;
    unitPrice: number;
};

type SubType = {
    id: number;
    code: string;
    name: string;
    productType: string;
    isActive: number;
};

type SettingRow = {
    subTypeCode: string;
    productTypeCode: string;
    apiEnabled: number;
    sortMethod: string;
    dailyMaxParticipation: string;
    rejoinLimitDays: string;
    unitPrice: string;
};

type LinkedProduct = {
    productId: number;
    weight: number;
    isActive: number;
    productTitle: string | null;
    productType: string | null;
    subTypeCode: string | null;
};

type ProductField = { fieldKey: string; label: string };

const SORT_OPTIONS = [
    { value: "sequential", label: "순서대로" },
    { value: "random", label: "랜덤" },
    { value: "place_sort", label: "플레이스 정렬" },
    { value: "least_participation", label: "일참여 작은 순" },
];

// 리워드 유형에서만 정렬/참여 제한 노출
const isRewardType = (code: string) => code === "REWARD";

type Tab = "basic" | "settings" | "linked" | "payload" | "missionsApi" | "missionFields";

export default function MediaDetailPage() {
    const { id } = useParams<{ id: string }>();
    const mediaId = Number(id);
    const [tab, setTab] = useState<Tab>("basic");

    const [media, setMedia] = useState<MediaSource | null>(null);
    const [pTypes, setPTypes] = useState<ProductType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);
    const [linkedProducts, setLinkedProducts] = useState<LinkedProduct[]>([]);
    const [loading, setLoading] = useState(true);

    // 기본정보 편집
    const [form, setForm] = useState<Partial<MediaSource>>({});
    const [basicSaving, setBasicSaving] = useState(false);
    const [basicMsg, setBasicMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

    // 세부유형별 설정 편집 (동적 행 목록)
    const [settingRows, setSettingRows] = useState<SettingRow[]>([]);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [settingsMsg, setSettingsMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

    // 페이로드 탭
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [productFields, setProductFields] = useState<ProductField[]>([]);

    const loadAll = useCallback(async () => {
        setLoading(true);
        try {
            const [mRes, ptRes, stRes, sRes, lpRes] = await Promise.all([
                apiFetch(`/api/v1/hq/media-sources/${mediaId}`),
                apiFetch("/api/v1/hq/product-types"),
                apiFetch("/api/v1/hq/sub-types"),
                apiFetch(`/api/v1/hq/media-sources/${mediaId}/product-settings`),
                apiFetch(`/api/v1/hq/media-sources/${mediaId}/linked-products`),
            ]);
            const mJson = await mRes.json() as { data?: MediaSource };
            const ptJson = await ptRes.json() as { data?: ProductType[] };
            const stJson = await stRes.json() as { data?: SubType[] };
            const sJson = await sRes.json() as { data?: ProductSetting[] };
            const lpJson = await lpRes.json() as { data?: LinkedProduct[] };

            if (mJson.data) { setMedia(mJson.data); setForm(mJson.data); }
            if (ptJson.data) setPTypes(ptJson.data);
            if (stJson.data) setSubTypes(stJson.data);
            if (lpJson.data) setLinkedProducts(lpJson.data);

            const rows: SettingRow[] = (sJson.data ?? []).map((s) => ({
                subTypeCode: s.subTypeCode,
                productTypeCode: s.productTypeCode,
                apiEnabled: s.apiEnabled,
                sortMethod: s.sortMethod,
                dailyMaxParticipation: String(s.dailyMaxParticipation),
                rejoinLimitDays: String(s.rejoinLimitDays),
                unitPrice: String(s.unitPrice),
            }));
            setSettingRows(rows);
        } catch { /* ignore */ }
        finally { setLoading(false); }
    }, [mediaId]);

    useEffect(() => { loadAll(); }, [loadAll]);

    // 페이로드 탭에서 선택된 상품의 필드 목록 로드
    useEffect(() => {
        if (!selectedProductId) { setProductFields([]); return; }
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/products/${selectedProductId}/fields`);
                const json = await res.json() as { data?: { fieldKey: string; label: string }[] };
                setProductFields(json.data ?? []);
            } catch { setProductFields([]); }
        })();
    }, [selectedProductId]);

    // ── 기본 정보 저장 ──
    const handleBasicSave = async () => {
        if (!media) return;
        setBasicSaving(true);
        setBasicMsg(null);

        const payload: Record<string, unknown> = {};
        const keys: (keyof MediaSource)[] = [
            "name", "code", "adapterType", "apiEndpoint", "apiKey", "apiSecret",
            "webhookUrl", "hmacSecret", "fetchInterval",
            "operationMode", "allowedIps", "managerUserId", "status",
        ];
        for (const k of keys) {
            const next = form[k];
            if (next !== media[k]) {
                if (k === "fetchInterval") payload[k] = Number(next);
                else if (k === "managerUserId") payload[k] = next === null || next === "" ? null : Number(next);
                else if (next === "" && (k === "apiEndpoint" || k === "apiKey" || k === "apiSecret" || k === "webhookUrl" || k === "hmacSecret" || k === "allowedIps")) payload[k] = null;
                else payload[k] = next;
            }
        }

        if (Object.keys(payload).length === 0) {
            setBasicMsg({ type: "error", text: "변경된 내용이 없습니다" });
            setBasicSaving(false);
            return;
        }

        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            });
            const json = await res.json() as { data?: MediaSource; error?: { message: string } };
            if (!res.ok) { setBasicMsg({ type: "error", text: json.error?.message ?? "저장 실패" }); return; }
            if (json.data) { setMedia(json.data); setForm(json.data); }
            setBasicMsg({ type: "success", text: "기본 정보가 저장되었습니다" });
            setTimeout(() => setBasicMsg(null), 3000);
        } catch { setBasicMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setBasicSaving(false); }
    };

    // ── 세부유형 설정 저장 ──
    const handleAddRow = (subTypeCode: string) => {
        const st = subTypes.find((s) => s.code === subTypeCode);
        if (!st) return;
        if (settingRows.some((r) => r.subTypeCode === subTypeCode)) return;
        setSettingRows((prev) => [...prev, {
            subTypeCode: st.code,
            productTypeCode: st.productType,
            apiEnabled: 1,
            sortMethod: "sequential",
            dailyMaxParticipation: "5",
            rejoinLimitDays: "1",
            unitPrice: "",
        }]);
        setSettingsMsg(null);
    };

    const handleRemoveRow = (subTypeCode: string) => {
        setSettingRows((prev) => prev.filter((r) => r.subTypeCode !== subTypeCode));
        setSettingsMsg(null);
    };

    const handleRowChange = (subTypeCode: string, field: keyof SettingRow, value: string | number) => {
        setSettingRows((prev) => prev.map((r) => r.subTypeCode === subTypeCode ? { ...r, [field]: value } : r));
    };

    const handleSettingsSave = async () => {
        setSettingsSaving(true);
        setSettingsMsg(null);

        const invalidRow = settingRows.find((r) => !r.unitPrice || Number(r.unitPrice) <= 0);
        if (invalidRow) {
            const st = subTypes.find((s) => s.code === invalidRow.subTypeCode);
            setSettingsMsg({ type: "error", text: `'${st?.name ?? invalidRow.subTypeCode}'의 단가를 입력해주세요` });
            setSettingsSaving(false);
            return;
        }

        const toSave = settingRows.map((r) => ({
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
            if (!res.ok) { setSettingsMsg({ type: "error", text: json.error?.message ?? "저장 실패" }); return; }
            setSettingsMsg({ type: "success", text: `${toSave.length}개 세부유형 설정이 저장되었습니다` });
            setTimeout(() => setSettingsMsg(null), 3000);
        } catch { setSettingsMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setSettingsSaving(false); }
    };

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <Link href="/media" className="text-[14px] text-primary hover:underline">&larr; 매체 목록</Link>
                <h1 className="mt-2 text-2xl text-heading">{media?.name ?? "매체"}</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">{media?.code}</p>
            </div>

            {/* 탭 */}
            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {([
                    ["basic", "기본 정보"],
                    ["settings", "세부유형별 단가·설정"],
                    ["linked", "연결된 상품"],
                    ["missionsApi", "미션 리스트 API"],
                    ["missionFields", "미션 리스트 필드"],
                    ["payload", "포스트백 페이로드"],
                ] as const).map(([key, label]) => (
                    <button key={key} onClick={() => setTab(key)}
                        className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
                            tab === key ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-heading"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "basic" && (
                <BasicTab
                    media={media}
                    form={form}
                    setForm={setForm}
                    saving={basicSaving}
                    msg={basicMsg}
                    onSave={handleBasicSave}
                />
            )}
            {tab === "settings" && (
                <SettingsTab
                    subTypes={subTypes}
                    pTypes={pTypes}
                    rows={settingRows}
                    onAdd={handleAddRow}
                    onRemove={handleRemoveRow}
                    onChange={handleRowChange}
                    saving={settingsSaving}
                    msg={settingsMsg}
                    onSave={handleSettingsSave}
                />
            )}
            {tab === "linked" && <LinkedProductsTab linkedProducts={linkedProducts} />}
            {tab === "missionsApi" && (
                <MissionsApiTab mediaId={mediaId} mediaCode={media?.code ?? ""} apiKey={media?.apiKey ?? null} />
            )}
            {tab === "missionFields" && (
                <MissionFieldsTab
                    mediaId={mediaId}
                    linkedProducts={linkedProducts}
                    selectedProductId={selectedProductId}
                    onSelectProduct={setSelectedProductId}
                    productFields={productFields}
                />
            )}
            {tab === "payload" && (
                <PayloadTab
                    mediaId={mediaId}
                    linkedProducts={linkedProducts}
                    selectedProductId={selectedProductId}
                    onSelectProduct={setSelectedProductId}
                    productFields={productFields}
                />
            )}
        </div>
    );
}

// ─── 기본 정보 탭 ───

type BasicTabProps = {
    media: MediaSource | null;
    form: Partial<MediaSource>;
    setForm: React.Dispatch<React.SetStateAction<Partial<MediaSource>>>;
    saving: boolean;
    msg: { type: "error" | "success"; text: string } | null;
    onSave: () => void;
};

function BasicTab({ media, form, setForm, saving, msg, onSave }: BasicTabProps) {
    if (!media) return null;
    const handle = (k: keyof MediaSource, v: string | number | null) => setForm((p) => ({ ...p, [k]: v }));

    return (
        <section className="rounded-xl border border-border bg-background p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[16px] font-medium text-heading">기본 정보</h2>
                <button onClick={onSave} disabled={saving}
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "기본정보 저장"}
                </button>
            </div>
                {msg && (
                    <div className={`mb-4 rounded-lg px-4 py-2.5 text-[13px] ${
                        msg.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"
                    }`}>{msg.text}</div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">매체명</label>
                        <input type="text" value={form.name ?? ""} onChange={(e) => handle("name", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">코드</label>
                        <input type="text" value={form.code ?? ""} onChange={(e) => handle("code", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono text-foreground outline-none focus:border-primary" />
                        <p className="mt-1 text-[11px] text-muted">영문/숫자/-/_ 사용 가능</p>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">어댑터 유형</label>
                        <select value={form.adapterType ?? ""} onChange={(e) => handle("adapterType", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="PULL">PULL</option>
                            <option value="PUSH">PUSH</option>
                            <option value="HYBRID">HYBRID</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">폴링 간격 (초)</label>
                        <input type="number" value={form.fetchInterval ?? 300} onChange={(e) => handle("fetchInterval", Number(e.target.value))}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" min={10} />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">상태</label>
                        <select value={form.status ?? "inactive"} onChange={(e) => handle("status", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="active">활성</option>
                            <option value="inactive">비활성</option>
                            <option value="suspended">정지</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">운영 모드</label>
                        <select value={form.operationMode ?? "self"} onChange={(e) => handle("operationMode", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="self">자체 운영 (우리 랜딩)</option>
                            <option value="partner">매체사 운영</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">허용 IP</label>
                        <input type="text" value={form.allowedIps ?? ""} onChange={(e) => handle("allowedIps", e.target.value)}
                            placeholder="1.2.3.4, 5.6.7.8"
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">담당자</label>
                        <UserSearchSelect value={form.managerUserId ?? null} onChange={(id) => handle("managerUserId", id)} placeholder="이름/이메일로 검색..." />
                        <p className="mt-1 text-[12px] text-muted">전체 회원 중에서 검색해 선택. 매체 통계/비용 청구 시 사용됩니다.</p>
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Endpoint</label>
                        <input type="url" value={form.apiEndpoint ?? ""} onChange={(e) => handle("apiEndpoint", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Key</label>
                        <input type="text" value={form.apiKey ?? ""} onChange={(e) => handle("apiKey", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Secret</label>
                        <input type="password" value={form.apiSecret ?? ""} onChange={(e) => handle("apiSecret", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">Webhook URL</label>
                        <input type="url" value={form.webhookUrl ?? ""} onChange={(e) => handle("webhookUrl", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">HMAC Secret</label>
                        <input type="password" value={form.hmacSecret ?? ""} onChange={(e) => handle("hmacSecret", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                </div>
        </section>
    );
}

// ─── 세부유형별 단가·설정 탭 (동적 행) ───

type SettingsTabProps = {
    subTypes: SubType[];
    pTypes: ProductType[];
    rows: SettingRow[];
    onAdd: (subTypeCode: string) => void;
    onRemove: (subTypeCode: string) => void;
    onChange: (subTypeCode: string, field: keyof SettingRow, value: string | number) => void;
    saving: boolean;
    msg: { type: "error" | "success"; text: string } | null;
    onSave: () => void;
};

function SettingsTab({ subTypes, pTypes, rows, onAdd, onRemove, onChange, saving, msg, onSave }: SettingsTabProps) {
    const [pickerOpen, setPickerOpen] = useState(false);
    const usedCodes = new Set(rows.map((r) => r.subTypeCode));
    const available = subTypes.filter((st) => !usedCodes.has(st.code) && st.isActive === 1);

    // 대분류별로 사용 가능한 세부유형 묶음
    const availableByType = pTypes.map((pt) => ({
        type: pt,
        subs: available.filter((s) => s.productType === pt.code),
    })).filter((g) => g.subs.length > 0);

    const ptName = (code: string) => pTypes.find((p) => p.code === code)?.name ?? code;
    const stName = (code: string) => subTypes.find((s) => s.code === code)?.name ?? code;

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
                                            <button key={st.code} onClick={() => { onAdd(st.code); setPickerOpen(false); }}
                                                className="block w-full px-3 py-1.5 text-left text-[14px] text-foreground hover:bg-background-secondary">
                                                {st.name} <span className="text-[12px] text-muted">({st.code})</span>
                                            </button>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <button onClick={onSave} disabled={saving}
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
                                        <button onClick={() => onChange(r.subTypeCode, "apiEnabled", r.apiEnabled ? 0 : 1)}
                                            className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${r.apiEnabled ? "bg-success/10 text-success hover:bg-success/20" : "bg-muted/10 text-muted hover:bg-muted/20"}`}>
                                            {r.apiEnabled ? "ON" : "OFF"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <select value={r.sortMethod} onChange={(ev) => onChange(r.subTypeCode, "sortMethod", ev.target.value)}
                                                className="rounded-lg border border-border bg-background px-2 py-1.5 text-[14px] text-foreground outline-none focus:border-primary">
                                                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                            </select>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <>
                                                <input type="number" value={r.dailyMaxParticipation}
                                                    onChange={(ev) => onChange(r.subTypeCode, "dailyMaxParticipation", ev.target.value)}
                                                    className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-[14px] tabular-nums text-foreground outline-none focus:border-primary" min={1} />
                                                <span className="ml-1 text-[13px] text-muted">회</span>
                                            </>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        {reward ? (
                                            <>
                                                <input type="number" value={r.rejoinLimitDays}
                                                    onChange={(ev) => onChange(r.subTypeCode, "rejoinLimitDays", ev.target.value)}
                                                    className="w-16 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-[14px] tabular-nums text-foreground outline-none focus:border-primary" min={0} />
                                                <span className="ml-1 text-[13px] text-muted">일</span>
                                            </>
                                        ) : (<span className="text-[13px] text-muted">—</span>)}
                                    </td>
                                    <td className="px-4 py-2 text-right">
                                        <input type="number" value={r.unitPrice}
                                            onChange={(ev) => onChange(r.subTypeCode, "unitPrice", ev.target.value)}
                                            placeholder="0" min={0} step={1}
                                            className="w-24 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-[14px] tabular-nums text-foreground outline-none focus:border-primary" />
                                        <span className="ml-1 text-[13px] text-muted">원</span>
                                    </td>
                                    <td className="px-4 py-2 text-center">
                                        <button onClick={() => onRemove(r.subTypeCode)}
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

// ─── 연결된 상품 탭 ───

function LinkedProductsTab({ linkedProducts }: { linkedProducts: LinkedProduct[] }) {
    return (
        <section className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[16px] font-medium text-heading">연결된 상품</h2>
                    <p className="mt-0.5 text-[13px] text-muted">상품 편집 페이지에서 &quot;노출 매체&quot;로 연결</p>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">상품 ID</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">유형 / 세부유형</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">가중치</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">활성</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {linkedProducts.length === 0 ? (
                            <tr><td colSpan={5} className="px-5 py-10 text-center text-muted">연결된 상품이 없습니다</td></tr>
                        ) : linkedProducts.map((p) => (
                            <tr key={p.productId} className="transition-colors hover:bg-background-secondary">
                                <td className="px-5 py-3 tabular-nums text-muted">{p.productId}</td>
                                <td className="px-4 py-3 text-heading">
                                    <Link href={`/products/${p.productId}/edit`} className="hover:text-primary">{p.productTitle ?? "-"}</Link>
                                </td>
                                <td className="px-4 py-3 text-foreground-secondary">{p.productType ?? "-"}{p.subTypeCode ? ` / ${p.subTypeCode}` : ""}</td>
                                <td className="px-4 py-3 text-right tabular-nums text-foreground">{p.weight}%</td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`text-[13px] font-medium ${p.isActive ? "text-success" : "text-muted"}`}>
                                        {p.isActive ? "활성" : "비활성"}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

// ─── 포스트백 페이로드 탭 ───

type PayloadTabProps = {
    mediaId: number;
    linkedProducts: LinkedProduct[];
    selectedProductId: number | null;
    onSelectProduct: (id: number | null) => void;
    productFields: ProductField[];
};

function PayloadTab({ mediaId, linkedProducts, selectedProductId, onSelectProduct, productFields }: PayloadTabProps) {
    if (linkedProducts.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-border bg-background-secondary p-12 text-center">
                <p className="text-[14px] text-muted">먼저 상품 편집 페이지에서 이 매체를 &quot;노출 매체&quot;로 연결하세요.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <label className="mb-2 block text-[13px] font-medium text-foreground-secondary">상품 선택</label>
                <select value={selectedProductId ?? ""} onChange={(e) => onSelectProduct(e.target.value ? Number(e.target.value) : null)}
                    className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">-- 상품을 선택하세요 --</option>
                    {linkedProducts.map((p) => (
                        <option key={p.productId} value={p.productId}>
                            {p.productTitle ?? `#${p.productId}`} ({p.weight}%)
                        </option>
                    ))}
                </select>
                <p className="mt-2 text-[12px] text-muted">선택한 상품의 동적 필드를 매체 페이로드와 매핑합니다.</p>
            </div>

            {selectedProductId && (
                <div className="rounded-xl border border-border bg-background p-5">
                    <MediaPayloadFieldBuilder
                        key={`${mediaId}-${selectedProductId}`}
                        mediaId={mediaId}
                        productId={selectedProductId}
                        productFieldOptions={productFields.map((f) => ({ key: f.fieldKey, label: f.label }))}
                    />
                </div>
            )}
        </div>
    );
}

// ─── 미션 리스트 필드 탭 ───

type MissionFieldsTabProps = {
    mediaId: number;
    linkedProducts: LinkedProduct[];
    selectedProductId: number | null;
    onSelectProduct: (id: number | null) => void;
    productFields: ProductField[];
};

function MissionFieldsTab({ mediaId, linkedProducts, selectedProductId, onSelectProduct, productFields }: MissionFieldsTabProps) {
    const [scope, setScope] = useState<"global" | "product">("global");

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <div className="mb-3 flex items-center gap-2">
                    <label className="text-[13px] font-medium text-foreground-secondary">적용 범위</label>
                    <div className="flex gap-1 rounded-lg border border-border bg-background-secondary p-1">
                        <button type="button" onClick={() => setScope("global")}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${scope === "global" ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}>
                            전역 기본값
                        </button>
                        <button type="button" onClick={() => setScope("product")}
                            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${scope === "product" ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}>
                            상품별 override
                        </button>
                    </div>
                </div>
                {scope === "product" && (
                    <div className="mt-3">
                        <label className="mb-2 block text-[13px] font-medium text-foreground-secondary">상품 선택</label>
                        <select value={selectedProductId ?? ""} onChange={(e) => onSelectProduct(e.target.value ? Number(e.target.value) : null)}
                            className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="">-- 상품을 선택하세요 --</option>
                            {linkedProducts.map((p) => (
                                <option key={p.productId} value={p.productId}>
                                    {p.productTitle ?? `#${p.productId}`} ({p.weight}%)
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <p className="mt-2 text-[12px] text-muted">
                    {scope === "global"
                        ? "전역 기본값을 설정하면 이 매체의 모든 미션 리스트 응답이 이 구조를 따릅니다. 상품별 override가 우선합니다."
                        : "선택한 상품에만 적용되는 미션 리스트 필드입니다."}
                </p>
            </div>

            <div className="rounded-xl border border-border bg-background p-5">
                {scope === "global" ? (
                    <MediaMissionFieldBuilder key={`${mediaId}-global`} mediaId={mediaId} productId={null} />
                ) : selectedProductId ? (
                    <MediaMissionFieldBuilder
                        key={`${mediaId}-${selectedProductId}`}
                        mediaId={mediaId}
                        productId={selectedProductId}
                        productFieldOptions={productFields.map((f) => ({ key: f.fieldKey, label: f.label }))}
                    />
                ) : (
                    <p className="py-12 text-center text-[13.5px] text-muted">상품을 선택하세요.</p>
                )}
            </div>
        </div>
    );
}

// ─── 미션 리스트 API 탭 ───

type MissionsApiTabProps = {
    mediaId: number;
    mediaCode: string;
    apiKey: string | null;
};

type PreviewMission = {
    allocationId: number;
    campaignId: number;
    campaignCode: string | null;
    productType: string | null;
    title: string;
    description: string | null;
    price: number | null;
    sortMethod: string | null;
    dailyMaxParticipation: number | null;
    rejoinLimitDays: number | null;
    weight: number;
    remainingQuantity: number;
    startDate: string | null;
    endDate: string | null;
    fields: Record<string, string>;
};

function MissionsApiTab({ mediaId, mediaCode, apiKey }: MissionsApiTabProps) {
    const [preview, setPreview] = useState<PreviewMission[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const endpoint = `${origin}/api/v1/media/${mediaCode}/missions`;
    const curlExample = `curl -H "X-API-KEY: ${apiKey ?? "<API_KEY>"}" \
  ${endpoint}`;

    const runPreview = async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/missions-preview`);
            const json = await res.json() as { data?: PreviewMission[]; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "미리보기 실패"); return; }
            setPreview(json.data ?? []);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setLoading(false); }
    };

    const copyCurl = async () => {
        try { await navigator.clipboard.writeText(curlExample); } catch { /* ignore */ }
    };

    return (
        <section className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                <h2 className="mb-3 text-[16px] font-medium text-heading">외부 매체용 미션 리스트 API</h2>
                <p className="mb-4 text-[13px] text-foreground-secondary">
                    매체가 이 엔드포인트로 현재 참여 가능한 미션(진행 중인 주문) 리스트를 가져갑니다. X-API-KEY 헤더로 인증.
                </p>

                <div className="space-y-3">
                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">Endpoint</label>
                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2 text-[13px] font-mono text-foreground">
                            GET {endpoint}
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">
                            Headers
                        </label>
                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2 text-[13px] font-mono text-foreground">
                            X-API-KEY: {apiKey ? <span className="text-foreground">{apiKey}</span> : <span className="text-error">(API 키 미설정 — 기본 정보 탭에서 설정)</span>}
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label className="block text-[12px] font-medium text-foreground-secondary">cURL 예시</label>
                            <button onClick={copyCurl}
                                className="text-[12px] text-primary hover:underline">복사</button>
                        </div>
                        <pre className="overflow-x-auto rounded-lg border border-border bg-background-secondary px-3 py-2 text-[12px] font-mono text-foreground">{curlExample}</pre>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[16px] font-medium text-heading">응답 미리보기</h2>
                    <button onClick={runPreview} disabled={loading}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {loading ? "조회 중..." : "실행"}
                    </button>
                </div>
                {errorMsg && <div className="mb-3 rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{errorMsg}</div>}

                {preview === null ? (
                    <p className="text-[13px] text-muted">&ldquo;실행&rdquo; 버튼으로 응답을 확인하세요.</p>
                ) : preview.length === 0 ? (
                    <p className="text-[13px] text-muted">참여 가능한 미션이 없습니다. 진행 중(running) 주문 + 연결된 상품 + 세부유형 설정(apiEnabled=1) 을 확인하세요.</p>
                ) : (
                    <div className="space-y-3">
                        <p className="text-[13px] text-foreground-secondary">{preview.length}개 미션</p>
                        <div className="overflow-x-auto">
                            <table className="min-w-[700px] w-full border-collapse text-[13px]">
                                <thead>
                                    <tr className="border-b border-border text-left text-foreground-secondary">
                                        <th className="px-2 py-2 font-medium">campaignId</th>
                                        <th className="px-2 py-2 font-medium">code</th>
                                        <th className="px-2 py-2 font-medium">title</th>
                                        <th className="px-2 py-2 font-medium">단가</th>
                                        <th className="px-2 py-2 font-medium">잔여</th>
                                        <th className="px-2 py-2 font-medium">기간</th>
                                        <th className="px-2 py-2 font-medium">가중치</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {preview.map((p) => (
                                        <tr key={p.allocationId} className="border-b border-border/60">
                                            <td className="px-2 py-2 tabular-nums">{p.campaignId}</td>
                                            <td className="px-2 py-2 text-foreground-secondary">{p.campaignCode ?? "-"}</td>
                                            <td className="px-2 py-2 text-heading">{p.title}</td>
                                            <td className="px-2 py-2 tabular-nums">{p.price?.toLocaleString() ?? "-"}</td>
                                            <td className="px-2 py-2 tabular-nums">{p.remainingQuantity}</td>
                                            <td className="px-2 py-2 text-foreground-secondary text-[12px]">
                                                {p.startDate ?? "-"} ~ {p.endDate ?? "-"}
                                            </td>
                                            <td className="px-2 py-2 tabular-nums">{p.weight}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <details className="rounded-lg border border-border bg-background-secondary p-3">
                            <summary className="cursor-pointer text-[13px] font-medium text-foreground-secondary">전체 JSON 보기</summary>
                            <pre className="mt-2 max-h-96 overflow-auto text-[11px] text-foreground">{JSON.stringify(preview, null, 2)}</pre>
                        </details>
                    </div>
                )}
            </div>
        </section>
    );
}
