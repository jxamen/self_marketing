"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type MissionField = {
    fieldKey: string;
    label: string;
    fieldType: string;
    isRequired: number;
    valueSource: "static" | "computed" | "from_product_field";
    staticValue: string | null;
    computedKey: string | null;
    productFieldKey: string | null;
    transform: string | null;
    sortOrder: number;
};

const FIELD_TYPES = [
    { value: "STRING", label: "문자열" },
    { value: "NUMBER", label: "숫자" },
    { value: "URL", label: "URL" },
    { value: "DATE", label: "날짜" },
    { value: "JSON", label: "JSON" },
];

// 미션 리스트 응답에서 엔진이 제공하는 계산값 카탈로그
const COMPUTED_KEYS = [
    { value: "allocation_id", label: "Allocation ID (미션 단위 ID)" },
    { value: "order_id", label: "주문 ID" },
    { value: "campaign_id", label: "캠페인 ID (=주문 ID)" },
    { value: "campaign_code", label: "캠페인 코드 (subtype_productId)" },
    { value: "product_id", label: "상품 ID" },
    { value: "product_type", label: "상품 타입" },
    { value: "sub_type_code", label: "세부유형 코드" },
    { value: "product_title", label: "상품명" },
    { value: "description", label: "상품 설명" },
    { value: "title_with_keyword", label: "상품명 + 키워드 조합" },
    { value: "price", label: "단가 (unit_cost)" },
    { value: "sort_method", label: "정렬 방식" },
    { value: "daily_max", label: "일 최대 참여 수" },
    { value: "rejoin_limit", label: "재참여 제한(일)" },
    { value: "weight", label: "가중치" },
    { value: "remaining_qty", label: "잔여 수량" },
    { value: "allocated_qty", label: "할당 수량" },
    { value: "consumed_qty", label: "소진 수량" },
    { value: "start_date", label: "시작일" },
    { value: "end_date", label: "종료일" },
];

const TRANSFORMS = [
    { value: "", label: "변환 없음" },
    { value: "uppercase", label: "대문자" },
    { value: "lowercase", label: "소문자" },
    { value: "trim", label: "공백 제거" },
    { value: "format_date_ymd", label: "날짜 → YYYY-MM-DD" },
    { value: "format_date_iso", label: "날짜 → ISO" },
    { value: "json_array_first", label: "JSON 배열 → 첫 요소" },
    { value: "to_string", label: "문자열 변환" },
    { value: "to_number", label: "숫자 변환" },
];

function emptyField(sortOrder: number): MissionField {
    return {
        fieldKey: "",
        label: "",
        fieldType: "STRING",
        isRequired: 0,
        valueSource: "computed",
        staticValue: null,
        computedKey: "",
        productFieldKey: null,
        transform: null,
        sortOrder,
    };
}

type Props = {
    mediaId: number;
    /** null = 전역 기본값, number = 특정 상품 override */
    productId: number | null;
    productFieldOptions?: { key: string; label: string }[];
};

export function MediaMissionFieldBuilder({ mediaId, productId, productFieldOptions = [] }: Props) {
    const [fields, setFields] = useState<MissionField[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewJson, setPreviewJson] = useState<string>("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const qs = productId == null ? "" : `?productId=${productId}`;
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/mission-fields${qs}`);
            const json = await res.json() as { data?: MissionField[] };
            setFields(json.data ?? []);
        } catch { /* ignore */ }
        finally { setLoading(false); }
    }, [mediaId, productId]);

    useEffect(() => { load(); }, [load]);

    const addField = () => setFields((prev) => [...prev, emptyField(prev.length)]);
    const removeField = (i: number) => setFields((prev) => prev.filter((_, x) => x !== i).map((f, x) => ({ ...f, sortOrder: x })));
    const moveUp = (i: number) => {
        if (i === 0) return;
        setFields((prev) => {
            const n = [...prev];
            [n[i - 1], n[i]] = [n[i], n[i - 1]];
            return n.map((f, x) => ({ ...f, sortOrder: x }));
        });
    };
    const moveDown = (i: number) => setFields((prev) => {
        if (i === prev.length - 1) return prev;
        const n = [...prev];
        [n[i + 1], n[i]] = [n[i], n[i + 1]];
        return n.map((f, x) => ({ ...f, sortOrder: x }));
    });

    const updateField = <K extends keyof MissionField,>(i: number, key: K, value: MissionField[K]) => {
        setFields((prev) => prev.map((f, x) => {
            if (x !== i) return f;
            const u = { ...f, [key]: value };
            if (key === "valueSource") {
                u.staticValue = value === "static" ? "" : null;
                u.computedKey = value === "computed" ? "" : null;
                u.productFieldKey = value === "from_product_field" ? "" : null;
            }
            return u;
        }));
    };

    const handleSave = async () => {
        setErrorMsg("");
        setSuccessMsg("");

        for (const f of fields) {
            if (!f.fieldKey) { setErrorMsg("필드 키는 필수입니다"); return; }
            if (f.valueSource === "static" && !f.staticValue) {
                setErrorMsg(`'${f.fieldKey}': 고정값을 입력해주세요`); return;
            }
            if (f.valueSource === "computed" && !f.computedKey) {
                setErrorMsg(`'${f.fieldKey}': 계산값 키를 선택해주세요`); return;
            }
            if (f.valueSource === "from_product_field" && !f.productFieldKey) {
                setErrorMsg(`'${f.fieldKey}': 상품 필드 키를 입력해주세요`); return;
            }
        }

        setSaving(true);
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/mission-fields`, {
                method: "PUT",
                body: JSON.stringify({ productId, fields }),
            });
            const json = await res.json() as { data?: MissionField[]; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "저장 실패"); return; }
            if (json.data) setFields(json.data);
            setSuccessMsg("미션 리스트 필드가 저장되었습니다");
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(false); }
    };

    const openPreview = async () => {
        setPreviewOpen(true);
        setPreviewJson("로딩 중...");
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/missions-preview`);
            const j = await res.json() as { data?: unknown[]; error?: { message: string } };
            if (!res.ok) { setPreviewJson(`에러: ${j.error?.message ?? "요청 실패"}`); return; }
            setPreviewJson(JSON.stringify(j.data ?? [], null, 2));
        } catch { setPreviewJson("네트워크 오류"); }
    };

    if (loading) return <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>;

    return (
        <div>
            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[13px] text-foreground-secondary">
                    매체 미션 리스트 API 응답의 JSON 필드를 정의합니다.
                    {productId == null ? " (전역 기본값 — 상품별 override가 없을 때 사용)" : ` (상품 #${productId} 전용 override)`}
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={addField}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        + 필드 추가
                    </button>
                    <button onClick={openPreview}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        응답 미리보기
                    </button>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
            </div>

            {fields.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background-secondary p-12 text-center">
                    <p className="text-[14px] text-muted">등록된 필드가 없습니다. &ldquo;필드 추가&rdquo;로 시작하세요.</p>
                    <p className="mt-2 text-[12px] text-muted">설정하지 않으면 엔진 기본 응답 구조가 사용됩니다.</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <div className="min-w-[1100px]">
                        <div className="grid items-center gap-2 border-b border-border bg-background-secondary px-3 py-2 text-[12px] font-medium text-foreground-secondary"
                            style={{ gridTemplateColumns: "40px 1.2fr 1.2fr 0.9fr 1.1fr 1.6fr 70px 90px" }}>
                            <div>#</div>
                            <div>필드 키 *</div>
                            <div>라벨</div>
                            <div>타입</div>
                            <div>값 출처</div>
                            <div>값 / 키</div>
                            <div>변환</div>
                            <div className="text-right">작업</div>
                        </div>
                        {fields.map((f, i) => (
                            <div key={i} className="grid items-center gap-2 border-b border-border px-3 py-2 text-[13px]"
                                style={{ gridTemplateColumns: "40px 1.2fr 1.2fr 0.9fr 1.1fr 1.6fr 70px 90px" }}>
                                <div className="text-[12px] text-muted tabular-nums">{i + 1}</div>
                                <input type="text" value={f.fieldKey}
                                    onChange={(e) => updateField(i, "fieldKey", e.target.value)}
                                    placeholder="예: missionId"
                                    className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px] font-mono outline-none focus:border-primary" />
                                <input type="text" value={f.label}
                                    onChange={(e) => updateField(i, "label", e.target.value)}
                                    placeholder="설명(선택)"
                                    className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px] outline-none focus:border-primary" />
                                <select value={f.fieldType}
                                    onChange={(e) => updateField(i, "fieldType", e.target.value)}
                                    className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px]">
                                    {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                                <select value={f.valueSource}
                                    onChange={(e) => updateField(i, "valueSource", e.target.value as MissionField["valueSource"])}
                                    className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px]">
                                    <option value="computed">계산값</option>
                                    <option value="from_product_field">상품 필드</option>
                                    <option value="static">고정값</option>
                                </select>
                                {f.valueSource === "static" ? (
                                    <input type="text" value={f.staticValue ?? ""}
                                        onChange={(e) => updateField(i, "staticValue", e.target.value)}
                                        placeholder="고정값"
                                        className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px] font-mono outline-none focus:border-primary" />
                                ) : f.valueSource === "computed" ? (
                                    <select value={f.computedKey ?? ""}
                                        onChange={(e) => updateField(i, "computedKey", e.target.value)}
                                        className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px]">
                                        <option value="">선택...</option>
                                        {COMPUTED_KEYS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                                    </select>
                                ) : productFieldOptions.length > 0 ? (
                                    <select value={f.productFieldKey ?? ""}
                                        onChange={(e) => updateField(i, "productFieldKey", e.target.value)}
                                        className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px]">
                                        <option value="">선택...</option>
                                        {productFieldOptions.map((p) => <option key={p.key} value={p.key}>{p.label || p.key}</option>)}
                                    </select>
                                ) : (
                                    <input type="text" value={f.productFieldKey ?? ""}
                                        onChange={(e) => updateField(i, "productFieldKey", e.target.value)}
                                        placeholder="예: keyword"
                                        className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px] font-mono outline-none focus:border-primary" />
                                )}
                                <select value={f.transform ?? ""}
                                    onChange={(e) => updateField(i, "transform", e.target.value || null)}
                                    disabled={f.valueSource !== "from_product_field"}
                                    className="rounded-md border border-border bg-background px-1.5 py-1.5 text-[12px] disabled:opacity-40">
                                    {TRANSFORMS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                                <div className="flex justify-end gap-0.5">
                                    <button onClick={() => moveUp(i)} disabled={i === 0} title="위로"
                                        className="rounded px-1.5 py-1 text-[12px] hover:bg-background-secondary disabled:opacity-30">↑</button>
                                    <button onClick={() => moveDown(i)} disabled={i === fields.length - 1} title="아래로"
                                        className="rounded px-1.5 py-1 text-[12px] hover:bg-background-secondary disabled:opacity-30">↓</button>
                                    <button onClick={() => removeField(i)} title="삭제"
                                        className="rounded px-1.5 py-1 text-[12px] text-error hover:bg-error/10">✕</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {previewOpen && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => setPreviewOpen(false)}>
                    <div className="flex max-h-[calc(100vh-4rem)] w-[calc(100%-2rem)] max-w-3xl flex-col overflow-hidden rounded-xl bg-background p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-[16px] font-semibold text-heading">미션 리스트 응답 미리보기</h2>
                            <button onClick={() => setPreviewOpen(false)} className="rounded px-2 py-1 text-[13px] hover:bg-background-secondary">닫기</button>
                        </div>
                        <p className="mb-2 text-[11.5px] text-muted">저장된 설정을 기준으로 실제 활성 주문 상위 30건을 불러옵니다.</p>
                        <pre className="max-h-[calc(100vh-14rem)] flex-1 overflow-auto rounded-lg bg-neutral-900 p-3 text-[11.5px] text-neutral-100">{previewJson}</pre>
                    </div>
                </div>
            )}
        </div>
    );
}
