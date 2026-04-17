"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
// 상품 유형은 DB에서 로드
import { FieldBuilder, type FieldItem, type GroupItem } from "./FieldBuilder";

type PType = {
    id: number;
    code: string;
    name: string;
    hasFulfillment: number;
    isActive: number;
};

type SubType = {
    id: number;
    productType: string;
    code: string;
    name: string;
    isActive: number;
};

type ProductFormData = {
    productType: string;
    subTypeCode: string;
    title: string;
    description: string;
    baseCost: number;
    minPrice: number;
    minQuantity: number;
    maxQuantity: number;
    minDays: number;
    quantityMode: "daily" | "total";
    minDailyQuantity: number;
    fieldRenderMode: "inline" | "step";
    defaultFulfillment: number;
    dailyCutoffHour: number | null;
    processWeekends: number;
    processHolidays: number;
    processingLagDays: number;
    isActive?: number;
};

type Props = {
    mode: "create" | "edit";
    initialData?: ProductFormData & { id?: number };
    initialFields?: FieldItem[];
    initialGroups?: GroupItem[];
    activeSection?: "basic" | "fields";
};

// PRODUCT_TYPE_LABELS는 DB에서 로드된 productTypes로 대체
// 하위 호환을 위한 fallback
export const PRODUCT_TYPE_LABELS: Record<string, string> = {
    REWARD: "참여형 리워드",
    EXPERIENCE: "체험단",
    SNS: "SNS",
    BLOG_REVIEW: "블로그 리뷰",
};

export function ProductForm({ mode, initialData, initialFields = [], initialGroups, activeSection = "basic" }: Props) {
    const router = useRouter();
    const [pTypes, setPTypes] = useState<PType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [fields, setFields] = useState<FieldItem[]>(initialFields);
    const [groups, setGroups] = useState<GroupItem[]>(
        initialGroups && initialGroups.length > 0 ? initialGroups : [
            { code: "basic",              name: "기본 정보",  isSystem: 0, sortOrder: 0 },
            { code: "schedule_quantity",  name: "일정 · 수량", isSystem: 1, sortOrder: 1 },
        ]
    );
    const [form, setForm] = useState<ProductFormData>({
        productType: initialData?.productType ?? "",
        subTypeCode: initialData?.subTypeCode ?? "",
        title: initialData?.title ?? "",
        description: initialData?.description ?? "",
        baseCost: initialData?.baseCost ?? 0,
        minPrice: initialData?.minPrice ?? 0,
        minQuantity: initialData?.minQuantity ?? 10,
        maxQuantity: initialData?.maxQuantity ?? 10000,
        minDays: initialData?.minDays ?? 1,
        quantityMode: initialData?.quantityMode ?? "daily",
        minDailyQuantity: initialData?.minDailyQuantity ?? 0,
        fieldRenderMode: initialData?.fieldRenderMode ?? "inline",
        defaultFulfillment: initialData?.defaultFulfillment ?? 100,
        dailyCutoffHour: initialData?.dailyCutoffHour ?? null,
        processWeekends: initialData?.processWeekends ?? 1,
        processHolidays: initialData?.processHolidays ?? 1,
        processingLagDays: initialData?.processingLagDays ?? 0,
        isActive: initialData?.isActive,
    });

    const currentPType = pTypes.find((p) => p.code === form.productType);
    const hasFulfillment = currentPType?.hasFulfillment === 1;
    const filteredSubTypes = subTypes.filter((s) => s.productType === form.productType && s.isActive === 1);

    useEffect(() => {
        Promise.all([
            apiFetch("/api/v1/hq/product-types").then((r) => r.json() as Promise<{ data?: PType[] }>),
            apiFetch("/api/v1/hq/sub-types").then((r) => r.json() as Promise<{ data?: SubType[] }>),
        ]).then(([ptJson, stJson]) => {
            if (ptJson.data) setPTypes(ptJson.data);
            if (stJson.data) setSubTypes(stJson.data);
        }).catch(() => {});
    }, []);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setForm((prev) => {
            const updated = { ...prev };
            if (["baseCost", "minPrice", "defaultFulfillment", "minQuantity", "maxQuantity", "minDays", "minDailyQuantity"].includes(name)) {
                (updated as Record<string, unknown>)[name] = Number(value);
            } else if (name === "productType") {
                updated.productType = value;
                updated.subTypeCode = "";
                const pt = pTypes.find((p) => p.code === value);
                if (!pt || pt.hasFulfillment !== 1) updated.defaultFulfillment = 100;
            } else {
                (updated as Record<string, unknown>)[name] = value;
            }
            return updated;
        });
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");
        setSaving(true);

        try {
            const url = mode === "create" ? "/api/v1/hq/products" : `/api/v1/hq/products/${initialData?.id}`;
            const method = mode === "create" ? "POST" : "PATCH";

            const body: Record<string, unknown> = {
                ...form,
                baseCost: Number(form.baseCost),
                minPrice: Number(form.minPrice),
                minQuantity: Number(form.minQuantity),
                maxQuantity: Number(form.maxQuantity),
                minDays: Number(form.minDays),
                quantityMode: form.quantityMode,
                minDailyQuantity: Number(form.minDailyQuantity),
                fieldRenderMode: form.fieldRenderMode,
                defaultFulfillment: Number(form.defaultFulfillment),
                dailyCutoffHour: form.dailyCutoffHour,
                processWeekends: Number(form.processWeekends),
                processHolidays: Number(form.processHolidays),
                processingLagDays: Number(form.processingLagDays),
            };
            if (!hasFulfillment) body.defaultFulfillment = 100;
            if (mode === "create") delete body.isActive;
            if (!body.subTypeCode) delete body.subTypeCode;
            if (!body.description) delete body.description;

            const res = await apiFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const json = await res.json() as { data?: { id?: number }; error?: { message?: string } };

            if (!res.ok) { setErrorMsg(json.error?.message ?? "저장에 실패했습니다"); return; }

            const productId = mode === "create" ? json.data?.id : initialData?.id;

            // ─── 그룹 동기화 ───
            // 1) 서버 상태 조회 → diff
            // 2) 신규 code (id 없음) → POST 생성
            // 3) 이름 변경/순서 변경 → PATCH
            // 4) 삭제된 code → DELETE (시스템 그룹 제외)
            if (productId) {
                try {
                    const gRes = await apiFetch(`/api/v1/hq/products/${productId}/field-groups`);
                    const gJson = await gRes.json() as { data?: GroupItem[] };
                    const serverGroups = gJson.data ?? [];
                    const serverByCode = new Map(serverGroups.map((g) => [g.code, g]));
                    const localByCode = new Map(groups.map((g) => [g.code, g]));

                    // 신규 그룹 생성
                    for (const g of groups) {
                        if (!serverByCode.has(g.code)) {
                            await apiFetch(`/api/v1/hq/products/${productId}/field-groups`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ code: g.code, name: g.name, sortOrder: g.sortOrder }),
                            });
                        }
                    }
                    // 이름 변경
                    for (const g of groups) {
                        const sg = serverByCode.get(g.code);
                        if (sg && sg.id && sg.name !== g.name) {
                            await apiFetch(`/api/v1/hq/products/${productId}/field-groups/${sg.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ name: g.name }),
                            });
                        }
                    }
                    // 삭제
                    for (const sg of serverGroups) {
                        if (sg.isSystem !== 1 && sg.id && !localByCode.has(sg.code)) {
                            await apiFetch(`/api/v1/hq/products/${productId}/field-groups/${sg.id}`, { method: "DELETE" });
                        }
                    }
                    // 순서 동기화 — 최종 그룹 id 배열로 PATCH
                    const finalGroupsRes = await apiFetch(`/api/v1/hq/products/${productId}/field-groups`);
                    const finalJson = await finalGroupsRes.json() as { data?: GroupItem[] };
                    const finalGroups = finalJson.data ?? [];
                    const orderIds = groups
                        .map((g) => finalGroups.find((sg) => sg.code === g.code)?.id)
                        .filter((id): id is number => typeof id === "number");
                    if (orderIds.length > 0) {
                        await apiFetch(`/api/v1/hq/products/${productId}/field-groups`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ order: orderIds }),
                        });
                    }
                } catch {
                    setErrorMsg("그룹 저장 중 오류"); return;
                }
            }

            // 빈 필드(라벨/키 미입력)는 자동 제외 후 sortOrder 재정렬
            const cleanFields = fields
                .filter((f) => f.fieldKey.trim() !== "" && f.label.trim() !== "")
                .map((f, i) => ({ ...f, sortOrder: i }));
            const skipped = fields.length - cleanFields.length;

            if (productId && cleanFields.length > 0) {
                const fieldsRes = await apiFetch(`/api/v1/hq/products/${productId}/fields`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fields: cleanFields.map((f) => ({
                            fieldKey: f.fieldKey, fieldType: f.fieldType, label: f.label,
                            placeholder: f.placeholder || undefined, helpText: f.helpText || undefined,
                            isRequired: f.isRequired, defaultValue: f.defaultValue || undefined,
                            optionsJson: f.optionsJson || undefined, validationJson: f.validationJson || undefined,
                            conditionJson: f.conditionJson || undefined,
                            groupCode: f.groupCode || undefined,
                            sortOrder: f.sortOrder,
                        })),
                    }),
                });
                if (!fieldsRes.ok) {
                    const fj = await fieldsRes.json() as { error?: { message?: string } };
                    setErrorMsg(fj.error?.message ?? "필드 저장 실패"); return;
                }
            }
            // 주의: 편집 모드에서 fields가 비어있더라도 빈 배열로 PUT 하지 않는다.
            // (저장 버튼 실수/에러로 전체 필드가 삭제되는 사고를 방지)
            // 필드를 전부 지우려면 개별 삭제 UI를 사용.

            setSuccessMsg(skipped > 0
                ? `저장되었습니다 (라벨 미입력 필드 ${skipped}개 제외됨)`
                : "저장되었습니다");
            // 생성 모드: 새로 만든 상품의 수정 페이지로 이동 (편집 계속 가능)
            if (mode === "create" && productId) {
                router.push(`/products/${productId}/edit`);
            }
            // 수정 모드: 현재 페이지에 그대로 머무름
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {errorMsg && (
                <div className="mb-6 rounded-lg border border-error/30 bg-error/5 px-4 py-3 text-[14px] text-error">{errorMsg}</div>
            )}
            {successMsg && (
                <div className="mb-6 rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-[14px] text-success">{successMsg}</div>
            )}

            <div className={activeSection === "basic" ? "space-y-6" : "hidden"}>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* 기본 정보 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">기본 정보</h2>
                    <button type="submit" disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : mode === "create" ? "상품 등록" : "변경사항 저장"}
                    </button>
                </div>
                <div className="space-y-5 p-6">
                    {mode === "edit" && (
                        <div className="flex items-center justify-between rounded-lg border border-border bg-background-secondary px-4 py-3">
                            <div>
                                <p className="text-[14px] font-medium text-foreground">상품 상태</p>
                                <p className="mt-0.5 text-[12px] text-muted">비활성화 시 신규 주문을 받지 않습니다</p>
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2">
                                <span className={`text-[13px] font-medium ${form.isActive === 1 ? "text-primary" : "text-muted"}`}>
                                    {form.isActive === 1 ? "활성" : "비활성"}
                                </span>
                                <button type="button"
                                    role="switch"
                                    aria-checked={form.isActive === 1}
                                    onClick={() => setForm((prev) => ({ ...prev, isActive: prev.isActive === 1 ? 0 : 1 }))}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive === 1 ? "bg-primary" : "bg-border"}`}>
                                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${form.isActive === 1 ? "translate-x-5" : "translate-x-0.5"}`} />
                                </button>
                            </label>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                                상품 유형 <span className="text-error">*</span>
                            </label>
                            <select name="productType" value={form.productType} onChange={handleChange} required disabled={mode === "edit"}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60">
                                <option value="">상품 유형을 선택하세요</option>
                                {pTypes.filter((p) => p.isActive === 1).map((pt) => (
                                    <option key={pt.code} value={pt.code}>{pt.name}</option>
                                ))}
                            </select>
                        </div>

                        {form.productType && filteredSubTypes.length > 0 && (
                            <div>
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">세부 유형</label>
                                <div className="flex items-center gap-2">
                                    <select name="subTypeCode" value={form.subTypeCode} onChange={handleChange} disabled={mode === "edit"}
                                        className="flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60">
                                        <option value="">선택 (선택사항)</option>
                                        {filteredSubTypes.map((sub) => (
                                            <option key={sub.code} value={sub.code}>{sub.name}</option>
                                        ))}
                                    </select>
                                    <button type="button" onClick={() => router.push("/products?openSubType=1")}
                                        className="flex-shrink-0 rounded-lg border border-border px-3 py-2.5 text-[14px] text-muted hover:bg-background-secondary hover:text-foreground" title="세부 유형 관리">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                                            <circle cx="8" cy="8" r="3" /><circle cx="8" cy="8" r="6.5" strokeDasharray="2.5 2" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">상품명 <span className="text-error">*</span></label>
                        <input type="text" name="title" value={form.title} onChange={handleChange} required maxLength={200} placeholder="예: 네이버 플레이스 퀴즈 참여"
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">설명</label>
                        <textarea name="description" value={form.description} onChange={handleChange} maxLength={2000} rows={3} placeholder="상품에 대한 설명을 입력하세요"
                            className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                </div>
            </div>

            {/* 상세 옵션 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="border-b border-border px-6 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">상세 옵션</h2>
                </div>
                <div className="space-y-5 p-6">
                    {hasFulfillment && (
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">기본 실참여율 (%)</label>
                            <input type="number" name="defaultFulfillment" value={form.defaultFulfillment} onChange={handleChange} min={0} max={100} step={0.1}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                            <p className="mt-1 text-[14px] text-muted">주문 수량 중 실제 참여 비율 (리워드형만 해당)</p>
                        </div>
                    )}

                    {/* 수량 모델 */}
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">수량 모델</label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.quantityMode === "daily" ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                                <input type="radio" name="quantityMode" value="daily" checked={form.quantityMode === "daily"}
                                    onChange={() => setForm((p) => ({ ...p, quantityMode: "daily" }))}
                                    className="mt-0.5 h-4 w-4 accent-primary" />
                                <div>
                                    <p className="text-[14px] font-medium text-foreground">일일 수량 × 기간</p>
                                    <p className="mt-0.5 text-[12px] text-muted">총수량 = 일수량 × 진행일수 (리워드/블로그 리뷰 등)</p>
                                </div>
                            </label>
                            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.quantityMode === "total" ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                                <input type="radio" name="quantityMode" value="total" checked={form.quantityMode === "total"}
                                    onChange={() => setForm((p) => ({ ...p, quantityMode: "total" }))}
                                    className="mt-0.5 h-4 w-4 accent-primary" />
                                <div>
                                    <p className="text-[14px] font-medium text-foreground">총 모집 수</p>
                                    <p className="mt-0.5 text-[12px] text-muted">기간 무관, 총 인원수 직접 입력 (체험단 등)</p>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* 동적 필드 렌더 모드 */}
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">동적 필드 렌더 방식</label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.fieldRenderMode === "inline" ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                                <input type="radio" name="fieldRenderMode" value="inline" checked={form.fieldRenderMode === "inline"}
                                    onChange={() => setForm((p) => ({ ...p, fieldRenderMode: "inline" }))}
                                    className="mt-0.5 h-4 w-4 accent-primary" />
                                <div>
                                    <p className="text-[14px] font-medium text-foreground">인라인</p>
                                    <p className="mt-0.5 text-[12px] text-muted">한 페이지에 모든 그룹 표시 (기본)</p>
                                </div>
                            </label>
                            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.fieldRenderMode === "step" ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                                <input type="radio" name="fieldRenderMode" value="step" checked={form.fieldRenderMode === "step"}
                                    onChange={() => setForm((p) => ({ ...p, fieldRenderMode: "step" }))}
                                    className="mt-0.5 h-4 w-4 accent-primary" />
                                <div>
                                    <p className="text-[14px] font-medium text-foreground">스텝 위저드</p>
                                    <p className="mt-0.5 text-[12px] text-muted">그룹별 단계로 나눠 입력 (입력 항목이 많을 때)</p>
                                </div>
                            </label>
                        </div>
                    </div>

                </div>
            </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* 가격 및 수량 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="border-b border-border px-6 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">가격 및 수량</h2>
                </div>
                <div className="space-y-5 p-6">
                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">원가 (원) <span className="text-error">*</span></label>
                            <input type="number" name="baseCost" value={form.baseCost || ""} onChange={handleChange} required min={0} step={1} placeholder="0"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                            <p className="mt-1 text-[14px] text-muted">본사 원가 (HQ 전용)</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">최소 판매가 (원) <span className="text-error">*</span></label>
                            <input type="number" name="minPrice" value={form.minPrice || ""} onChange={handleChange} required min={0} step={1} placeholder="0"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                            <p className="mt-1 text-[14px] text-muted">총판 판매 하한가</p>
                        </div>
                    </div>

                    {form.baseCost > 0 && form.minPrice > 0 && form.baseCost > form.minPrice && (
                        <p className="text-[14px] text-error">원가는 최소 판매가 이하여야 합니다</p>
                    )}

                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                                {form.quantityMode === "total" ? "최소 모집 수" : "최소 주문수"}
                            </label>
                            <input type="number" name="minQuantity" value={form.minQuantity} onChange={handleChange} min={1} step={1}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">
                                {form.quantityMode === "total" ? "최대 모집 수" : "최대 주문수"}
                            </label>
                            <input type="number" name="maxQuantity" value={form.maxQuantity} onChange={handleChange} min={1} step={1}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                        </div>
                    </div>

                    {form.minQuantity > form.maxQuantity && (
                        <p className="text-[14px] text-error">최소 주문수는 최대 주문수 이하여야 합니다</p>
                    )}

                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">일 최소 주문 수량</label>
                            <input type="number" name="minDailyQuantity" value={form.minDailyQuantity} onChange={handleChange} min={0} step={1}
                                disabled={form.quantityMode !== "daily"}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums disabled:cursor-not-allowed disabled:opacity-50" />
                            <p className="mt-1 text-[12px] text-muted">
                                {form.quantityMode === "daily"
                                    ? "일일 수량 입력 시 이 값보다 작으면 주문 불가 (0 = 제한 없음)"
                                    : "수량 모델이 \"일일 수량 × 기간\"일 때만 사용"}
                            </p>
                        </div>
                        {form.productType === "REWARD" && (
                            <div>
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">최소 진행기간 (일)</label>
                                <input type="number" name="minDays" value={form.minDays} onChange={handleChange} min={1} step={1}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums" />
                                <p className="mt-1 text-[14px] text-muted">주문 시 최소 진행 일수 (시작일~종료일)</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ─── 접수/진행 스케줄 ─── */}
            <div className="rounded-xl border border-border bg-background">
                <div className="border-b border-border px-6 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">접수/진행 스케줄</h2>
                    <p className="mt-0.5 text-[13px] text-muted">상품별 영업일 규칙 — 마감 시간 이후/주말/공휴일 주문을 언제 접수하고 진행할지 결정합니다</p>
                </div>
                <div className="space-y-5 p-6">
                    {/* 마감 시간 */}
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">일일 접수 마감 시간</label>
                        <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-2 text-[14px]">
                                <input type="checkbox" checked={form.dailyCutoffHour !== null}
                                    onChange={(e) => setForm((p) => ({ ...p, dailyCutoffHour: e.target.checked ? 17 : null }))}
                                    className="h-4 w-4 accent-primary" />
                                <span className="text-foreground">마감 시간 설정</span>
                            </label>
                            {form.dailyCutoffHour !== null && (
                                <>
                                    <select value={form.dailyCutoffHour}
                                        onChange={(e) => setForm((p) => ({ ...p, dailyCutoffHour: Number(e.target.value) }))}
                                        className="w-28 rounded-lg border border-border bg-background px-3 py-2 text-[14px] tabular-nums outline-none focus:border-primary">
                                        {Array.from({ length: 24 }, (_, i) => (
                                            <option key={i} value={i}>{String(i).padStart(2, "0")}:00</option>
                                        ))}
                                    </select>
                                    <span className="text-[13px] text-muted">이후 주문은 다음 영업일에 접수</span>
                                </>
                            )}
                        </div>
                        <p className="mt-1 text-[12px] text-muted">예: 쇼핑은 17시 이후 주문 시 다음날 접수 · 미설정 시 24시간 즉시 접수</p>
                    </div>

                    {/* 주말 / 공휴일 */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-background p-3">
                            <input type="checkbox" checked={form.processWeekends === 1}
                                onChange={(e) => setForm((p) => ({ ...p, processWeekends: e.target.checked ? 1 : 0 }))}
                                className="mt-0.5 h-4 w-4 accent-primary" />
                            <div>
                                <p className="text-[14px] font-medium text-foreground">주말 처리</p>
                                <p className="mt-0.5 text-[12px] text-muted">체크 해제 시 토·일 주문은 월요일에 접수</p>
                            </div>
                        </label>
                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-background p-3">
                            <input type="checkbox" checked={form.processHolidays === 1}
                                onChange={(e) => setForm((p) => ({ ...p, processHolidays: e.target.checked ? 1 : 0 }))}
                                className="mt-0.5 h-4 w-4 accent-primary" />
                            <div>
                                <p className="text-[14px] font-medium text-foreground">공휴일 처리</p>
                                <p className="mt-0.5 text-[12px] text-muted">체크 해제 시 공휴일 주문은 다음 영업일에 접수</p>
                            </div>
                        </label>
                    </div>

                    {/* 진행 지연 */}
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">접수 → 진행 시작 지연</label>
                        <div className="flex items-center gap-3">
                            <select value={form.processingLagDays}
                                onChange={(e) => setForm((p) => ({ ...p, processingLagDays: Number(e.target.value) }))}
                                className="w-44 rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                                <option value={0}>당일 진행 (0일 지연)</option>
                                <option value={1}>익일 진행 (1일 지연)</option>
                                <option value={2}>2일 후 진행</option>
                                <option value={3}>3일 후 진행</option>
                            </select>
                            <span className="text-[13px] text-muted">영업일 기준</span>
                        </div>
                        <p className="mt-1 text-[12px] text-muted">예: 쇼핑은 접수 후 익일부터 진행 (1일 지연)</p>
                    </div>
                </div>
            </div>

            </div>

            </div>
            <div className={activeSection === "fields" ? "" : "hidden"}>
                <FieldBuilder fields={fields} onChange={setFields} groups={groups} onGroupsChange={setGroups}
                    onSave={async () => { await handleSubmit(); }} saving={saving} />
            </div>
        </form>
    );
}
