"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { AuthedImage } from "@/components/common/ImageUploadField";
import { formatAddressDisplay } from "@/components/common/AddressSearchInline";
import { parseMissionOptions, getMissionOption } from "@/lib/catalogs/mission-options";
import { parseTags } from "@/components/common/TagsInput";
import { ParticipationLogModal } from "@/components/common/ParticipationLogModal";

// ─── 타입 ───

type FieldValue = {
    id: number;
    fieldKey: string;
    fieldValue: string;
};

type FieldDef = {
    fieldKey: string;
    fieldType: string;
    label: string;
    isRequired: number;
    sortOrder: number;
};

export type OrderDetail = {
    id: number;
    distributorId: number;
    clientId: string;
    productId: number;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    status: string;
    track: string;
    fulfillmentRatio: number | null;
    canceledAt: string | null;
    cancelReason: string | null;
    completedAt: string | null;
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    productType: string | null;
    productTitle: string | null;
    clientName: string | null;
    distributorName: string | null;
    fieldValues: FieldValue[];
    fieldDefs?: FieldDef[];
};

type MediaAllocation = {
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

const STATUS_LABELS: Record<string, string> = {
    pending: "대기",
    reserved: "예약",
    running: "진행",
    completed: "종료",
    canceled: "취소",
    refunded: "환불",
};

const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning",
    reserved: "bg-primary/10 text-primary",
    running: "bg-info/10 text-info",
    completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted",
    refunded: "bg-error/10 text-error",
};

const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-1.5 text-[14px] text-foreground outline-none focus:border-primary tabular-nums";
const readonlyClass = "w-full rounded-lg border border-border bg-background-secondary px-3 py-1.5 text-[14px] text-foreground-secondary cursor-not-allowed";

// ─── 모달 ───

type Props = {
    orderId: number | string | null;
    onClose: () => void;
    onUpdated?: () => void;
    apiPrefix?: string; // "/api/v1/hq" (기본) 또는 "/api/v1/client"
    /** 세부 주문서 편집 모달을 열기 위한 콜백. 주어지면 "세부 주문서 보기/편집" 버튼 노출. */
    onOpenAllocations?: (orderId: number | string) => void;
};

export function OrderDetailModal({ orderId, onClose, onUpdated, apiPrefix = "/api/v1/hq", onOpenAllocations }: Props) {
    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [allocations, setAllocations] = useState<MediaAllocation[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [form, setForm] = useState({ quantity: 0, unitPrice: 0 });
    const [fieldForm, setFieldForm] = useState<Record<string, string>>({});

    const [logModal, setLogModal] = useState<null | {
        endpoint: string;
        title: string;
        subtitle?: string;
        showMedia?: boolean;
    }>(null);

    const openOrderLog = () => {
        if (!orderId) return;
        setLogModal({
            endpoint: `${apiPrefix}/orders/${orderId}/participations`,
            title: `주문 #${orderId} 전체 참여 로그`,
            subtitle: "모든 매체 합산",
            showMedia: true,
        });
    };

    useEffect(() => {
        if (!orderId) return;
        setLoading(true);
        setOrder(null);
        setAllocations([]);
        setErrorMsg("");
        setSuccessMsg("");

        const isHq = apiPrefix === "/api/v1/hq";
        const tasks: Promise<unknown>[] = [
            apiFetch(`${apiPrefix}/orders/${orderId}`)
                .then((r) => r.json() as Promise<{ data?: OrderDetail }>)
                .then((json) => {
                    if (json.data) {
                        setOrder(json.data);
                        setForm({ quantity: json.data.quantity, unitPrice: json.data.unitPrice });
                        const fv: Record<string, string> = {};
                        for (const f of json.data.fieldValues) fv[f.fieldKey] = f.fieldValue;
                        setFieldForm(fv);
                    }
                }),
        ];

        if (isHq) {
            tasks.push(
                apiFetch(`${apiPrefix}/orders/${orderId}/media-summary`)
                    .then((r) => r.json() as Promise<{ data?: MediaAllocation[] }>)
                    .then((json) => { if (json.data) setAllocations(json.data); })
                    .catch(() => { /* 권한 없거나 API 없으면 무시 */ }),
            );
        }

        Promise.all(tasks)
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [orderId, apiPrefix]);

    const canEdit = order && !["canceled", "refunded", "completed"].includes(order.status);

    const handleSave = async () => {
        if (!order) return;
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payload: Record<string, unknown> = {};
            if (form.quantity !== order.quantity) payload.quantity = form.quantity;
            if (form.unitPrice !== order.unitPrice) payload.unitPrice = form.unitPrice;

            const origFields: Record<string, string> = {};
            for (const f of order.fieldValues) origFields[f.fieldKey] = f.fieldValue;
            const changedFields: Record<string, string> = {};
            for (const [key, val] of Object.entries(fieldForm)) {
                if (val !== (origFields[key] ?? "")) changedFields[key] = val;
            }
            if (Object.keys(changedFields).length > 0) payload.fieldValues = changedFields;

            if (Object.keys(payload).length === 0) {
                setSuccessMsg("변경 사항이 없습니다");
                setTimeout(() => setSuccessMsg(""), 2000);
                setSaving(false);
                return;
            }

            const res = await apiFetch(`${apiPrefix}/orders/${order.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const json = await res.json() as { data?: OrderDetail; error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "수정에 실패했습니다");
                return;
            }

            if (json.data) {
                setOrder(json.data);
                setForm({ quantity: json.data.quantity, unitPrice: json.data.unitPrice });
                const fv: Record<string, string> = {};
                for (const f of json.data.fieldValues) fv[f.fieldKey] = f.fieldValue;
                setFieldForm(fv);
            }
            setSuccessMsg("저장되었습니다");
            onUpdated?.();
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSaving(false);
        }
    };

    const handleAction = useCallback(async (action: "cancel" | "status", payload: Record<string, unknown>) => {
        if (!orderId) return;
        const url = action === "cancel"
            ? `${apiPrefix}/orders/${orderId}/cancel`
            : `${apiPrefix}/orders/${orderId}/status`;
        const method = action === "cancel" ? "POST" : "PATCH";

        try {
            const res = await apiFetch(url, { method, body: JSON.stringify(payload) });
            if (res.ok) {
                const json = await res.json() as { data?: OrderDetail };
                if (json.data) setOrder((prev) => prev ? { ...prev, ...json.data } : prev);
                onUpdated?.();
            } else {
                const json = await res.json() as { error?: { message?: string } };
                alert(json.error?.message ?? "처리에 실패했습니다");
            }
        } catch {
            alert("네트워크 오류가 발생했습니다");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orderId, onUpdated]);

    const handleCancel = () => {
        if (!confirm("주문을 취소하면 결제 금액이 전액 환불됩니다.\n계속하시겠습니까?")) return;
        const reason = prompt("취소 사유를 입력하세요:");
        if (!reason) return;
        handleAction("cancel", { reason });
    };

    const handleStatusChange = (status: "reserved" | "running" | "completed") => {
        const labels: Record<string, string> = { reserved: "승인(예약)", running: "진행", completed: "종료" };
        const label = labels[status] ?? status;
        if (!confirm(`이 주문을 '${label}' 상태로 변경하시겠습니까?`)) return;
        handleAction("status", { status });
    };

    const formatDate = (iso: string | null) => {
        if (!iso) return "-";
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    };

    if (!orderId) return null;

    const totalPrice = form.quantity * form.unitPrice;

    const fieldDefs = order?.fieldDefs ?? [];
    const allFieldKeys = fieldDefs.length > 0
        ? fieldDefs.map((d) => d.fieldKey)
        : order?.fieldValues.map((f) => f.fieldKey) ?? [];
    const fieldLabelMap: Record<string, string> = {};
    const fieldTypeMap: Record<string, string> = {};
    for (const d of fieldDefs) {
        fieldLabelMap[d.fieldKey] = d.label;
        fieldTypeMap[d.fieldKey] = d.fieldType;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-5xl rounded-xl border border-border bg-background shadow-xl">
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-medium text-heading">주문 #{orderId}</h2>
                        {order && (
                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[order.status] ?? ""}`}>
                                {STATUS_LABELS[order.status] ?? order.status}
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* 본문 */}
                <div className="max-h-[calc(100vh-12rem)] overflow-y-auto px-6 py-5">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-muted">로딩 중...</p>
                        </div>
                    ) : !order ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-muted">주문을 찾을 수 없습니다</p>
                        </div>
                    ) : (
                        <>
                            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
                            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                            <div className="space-y-4 text-[14px]">
                                {/* 총판 / 클라이언트 / 상품 (읽기 전용) */}
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">총판</label>
                                        <p className="font-medium text-heading">{order.distributorName ?? `#${order.distributorId}`}</p>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">클라이언트</label>
                                        <p className="font-medium text-heading">{order.clientName ?? `#${order.clientId}`}</p>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">상품</label>
                                        <p className="font-medium text-heading">{order.productTitle ?? `#${order.productId}`}</p>
                                        {order.productType && <p className="text-[12px] text-muted">{order.productType}</p>}
                                    </div>
                                </div>

                                {/* 전체수량 / 단가 / 총액 (수정 가능) */}
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">전체수량</label>
                                        <input type="number" value={form.quantity} min={1}
                                            onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))}
                                            disabled={!canEdit} className={canEdit ? inputClass : readonlyClass} />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">단가 (원)</label>
                                        <input type="number" value={form.unitPrice} min={0} step={1}
                                            onChange={(e) => setForm((p) => ({ ...p, unitPrice: Number(e.target.value) }))}
                                            disabled={!canEdit} className={canEdit ? inputClass : readonlyClass} />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-foreground-secondary">총액</label>
                                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-1.5 tabular-nums font-medium text-heading">
                                            {totalPrice.toLocaleString()}원
                                        </div>
                                    </div>
                                </div>

                                {/* 동적 입력 필드 */}
                                {allFieldKeys.length > 0 && (() => {
                                    const topKeys = ["keyword", "place_url", "shop_url"];
                                    const dateKeys = ["start_date", "end_date"];
                                    const topFields = allFieldKeys.filter((k) => topKeys.includes(k));
                                    const restFields = allFieldKeys.filter((k) => !topKeys.includes(k) && !dateKeys.includes(k));
                                    const hasDateFields = allFieldKeys.includes("start_date") || allFieldKeys.includes("end_date");

                                    return (
                                        <>
                                            <div className="border-t border-border pt-4">
                                                <p className="mb-3 text-[14px] font-semibold text-heading">주문 입력 필드</p>
                                            </div>

                                            {/* 키워드 / 주소 (맨 위) */}
                                            {topFields.length > 0 && (
                                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                                    {topFields.map((key) => {
                                                        const label = fieldLabelMap[key] ?? key;
                                                        const fType = fieldTypeMap[key] ?? "TEXT";
                                                        const value = fieldForm[key] ?? "";
                                                        const inputType = fType === "URL" ? "url" : "text";
                                                        return (
                                                            <div key={key}>
                                                                <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                <input type={inputType} value={value}
                                                                    onChange={(e) => setFieldForm((p) => ({ ...p, [key]: e.target.value }))}
                                                                    disabled={!canEdit}
                                                                    className={canEdit ? inputClass : readonlyClass} />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* 시작일 / 종료일 한 줄 + 기간 */}
                                            {hasDateFields && (
                                                <div>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        {allFieldKeys.includes("start_date") && (
                                                            <div>
                                                                <label className="mb-1 block text-foreground-secondary">{fieldLabelMap["start_date"] ?? "시작일"}</label>
                                                                <input type="date" value={fieldForm["start_date"] ?? ""}
                                                                    onChange={(e) => setFieldForm((p) => ({ ...p, start_date: e.target.value }))}
                                                                    onClick={(e) => !e.currentTarget.disabled && (e.currentTarget as HTMLInputElement).showPicker?.()}
                                                                    disabled={!canEdit} className={`${canEdit ? inputClass : readonlyClass} ${canEdit ? "cursor-pointer" : ""}`} />
                                                            </div>
                                                        )}
                                                        {allFieldKeys.includes("end_date") && (
                                                            <div>
                                                                <label className="mb-1 block text-foreground-secondary">{fieldLabelMap["end_date"] ?? "종료일"}</label>
                                                                <input type="date" value={fieldForm["end_date"] ?? ""}
                                                                    onChange={(e) => setFieldForm((p) => ({ ...p, end_date: e.target.value }))}
                                                                    onClick={(e) => !e.currentTarget.disabled && (e.currentTarget as HTMLInputElement).showPicker?.()}
                                                                    disabled={!canEdit} className={`${canEdit ? inputClass : readonlyClass} ${canEdit ? "cursor-pointer" : ""}`} />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* 나머지 필드 + 일수량 옆에 총 기간 */}
                                            {restFields.length > 0 && (() => {
                                                const hasDailyQty = restFields.includes("daily_qty");
                                                const otherFields = restFields.filter((k) => k !== "daily_qty");
                                                const startDate = fieldForm["start_date"];
                                                const endDate = fieldForm["end_date"];
                                                let durationDays = 0;
                                                if (startDate && endDate) {
                                                    durationDays = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
                                                    if (durationDays < 0) durationDays = 0;
                                                }

                                                return (
                                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                                        {hasDailyQty && (
                                                            <>
                                                                <div>
                                                                    <label className="mb-1 block text-foreground-secondary">{fieldLabelMap["daily_qty"] ?? "일수량"}</label>
                                                                    <input type="number" value={fieldForm["daily_qty"] ?? ""}
                                                                        onChange={(e) => setFieldForm((p) => ({ ...p, daily_qty: e.target.value }))}
                                                                        disabled={!canEdit}
                                                                        className={canEdit ? inputClass : readonlyClass} />
                                                                </div>
                                                                <div>
                                                                    <label className="mb-1 block text-foreground-secondary">총 기간</label>
                                                                    <div className={readonlyClass}>
                                                                        {durationDays > 0 ? `${durationDays}일` : "-"}
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                        {otherFields.map((key) => {
                                                            const label = fieldLabelMap[key] ?? key;
                                                            const fType = fieldTypeMap[key] ?? "TEXT";
                                                            const value = fieldForm[key] ?? "";
                                                            if (fType === "IMAGE") {
                                                                let imgKeys: string[] = [];
                                                                try {
                                                                    const parsed = JSON.parse(value);
                                                                    if (Array.isArray(parsed)) imgKeys = parsed.filter((v): v is string => typeof v === "string");
                                                                } catch { if (value) imgKeys = [value]; }
                                                                return (
                                                                    <div key={key} className="md:col-span-2">
                                                                        <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                        {imgKeys.length === 0 ? (
                                                                            <div className={readonlyClass}>-</div>
                                                                        ) : (
                                                                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                                                                {imgKeys.map((k) => (
                                                                                    <div key={k} className="block aspect-square overflow-hidden rounded-lg border border-border bg-background-secondary">
                                                                                        <AuthedImage src={`/api/v1/client/order-files?key=${encodeURIComponent(k)}`} className="h-full w-full object-cover" />
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            }
                                                            if (fType === "ADDRESS") {
                                                                return (
                                                                    <div key={key} className="md:col-span-2">
                                                                        <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                        <div className={readonlyClass}>{formatAddressDisplay(value) || "-"}</div>
                                                                    </div>
                                                                );
                                                            }
                                                            if (fType === "TAGS") {
                                                                const tags = parseTags(value);
                                                                return (
                                                                    <div key={key} className="md:col-span-2">
                                                                        <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                        {tags.length === 0 ? (
                                                                            <div className={readonlyClass}>-</div>
                                                                        ) : (
                                                                            <div className="flex flex-wrap gap-1.5">
                                                                                {tags.map((t, i) => (
                                                                                    <span key={`${t}-${i}`} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[13px] text-primary">{t}</span>
                                                                                ))}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            }
                                                            if (fType === "MISSION_OPTIONS") {
                                                                const codes = parseMissionOptions(value);
                                                                return (
                                                                    <div key={key} className="md:col-span-2">
                                                                        <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                        {codes.length === 0 ? (
                                                                            <div className={readonlyClass}>-</div>
                                                                        ) : (
                                                                            <div className="flex flex-wrap gap-1.5">
                                                                                {codes.map((c) => {
                                                                                    const opt = getMissionOption(c);
                                                                                    if (!opt) return null;
                                                                                    return (
                                                                                        <span key={c} title={opt.desc}
                                                                                            className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-[12px] text-primary">
                                                                                            <span>{opt.icon}</span><span className="font-medium">{opt.label}</span>
                                                                                        </span>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            }
                                                            const inputType = fType === "NUMBER" ? "number" : fType === "DATE" ? "date" : fType === "URL" ? "url" : "text";
                                                            return (
                                                                <div key={key}>
                                                                    <label className="mb-1 block text-foreground-secondary">{label}</label>
                                                                    <input type={inputType} value={value}
                                                                        onChange={(e) => setFieldForm((p) => ({ ...p, [key]: e.target.value }))}
                                                                        disabled={!canEdit}
                                                                        className={canEdit ? inputClass : readonlyClass} />
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                );
                                            })()}
                                        </>
                                    );
                                })()}

                                {/* 세부 주문서 요약 + 이동 버튼 — HQ 에서만 */}
                                {apiPrefix === "/api/v1/hq" && (
                                    <div className="border-t border-border pt-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h3 className="text-[14px] font-semibold text-heading">세부 주문서 (매체별)</h3>
                                                <p className="mt-0.5 text-[12px] text-muted">
                                                    {allocations.length > 0
                                                        ? `${allocations.length}개 매체 · 총 할당 ${allocations.reduce((a, r) => a + r.allocatedQuantity, 0).toLocaleString()} · 소진 ${allocations.reduce((a, r) => a + r.consumedQuantity, 0).toLocaleString()} · 비용 ${allocations.reduce((a, r) => a + r.totalCost, 0).toLocaleString()}원`
                                                        : "생성된 세부 주문서가 없습니다."}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {allocations.length > 0 && (
                                                    <button type="button" onClick={openOrderLog}
                                                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] font-medium hover:bg-background-secondary">
                                                        전체 로그
                                                    </button>
                                                )}
                                                {onOpenAllocations && orderId && (
                                                    <button type="button" onClick={() => onOpenAllocations(orderId)}
                                                        className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
                                                        세부 주문서 보기/편집
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* 일시 정보 */}
                                <div className="border-t border-border pt-4">
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[14px]">
                                        <div className="flex justify-between"><span className="text-muted">생성일</span><span className="tabular-nums">{formatDate(order.createdAt)}</span></div>
                                        <div className="flex justify-between"><span className="text-muted">수정일</span><span className="tabular-nums">{formatDate(order.updatedAt)}</span></div>
                                        {order.completedAt && <div className="flex justify-between"><span className="text-muted">완료일</span><span className="tabular-nums">{formatDate(order.completedAt)}</span></div>}
                                        {order.canceledAt && <div className="flex justify-between"><span className="text-muted">취소일</span><span className="tabular-nums">{formatDate(order.canceledAt)}</span></div>}
                                        {order.cancelReason && <div className="col-span-2 flex justify-between"><span className="text-muted">취소 사유</span><span className="text-error">{order.cancelReason}</span></div>}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* 하단 액션 */}
                {order && !loading && (
                    <div className="flex items-center justify-between border-t border-border px-6 py-4">
                        <div>
                            {canEdit && (
                                <button onClick={handleCancel}
                                    className="rounded-lg border border-error/30 px-3 py-2 text-[14px] font-medium text-error hover:bg-error/5">
                                    주문 취소
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <button onClick={onClose}
                                className="rounded-lg border border-border px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                닫기
                            </button>
                            {order.status === "pending" && (() => {
                                const isFuture = fieldForm["start_date"] && new Date(fieldForm["start_date"]) > new Date();
                                return (
                                    <button onClick={() => handleStatusChange(isFuture ? "reserved" : "running")}
                                        className="rounded-lg bg-info px-4 py-2 text-[14px] font-medium text-white hover:opacity-90">
                                        승인
                                    </button>
                                );
                            })()}
                            {order.status === "reserved" && (
                                <button onClick={() => handleStatusChange("running")}
                                    className="rounded-lg bg-info px-4 py-2 text-[14px] font-medium text-white hover:opacity-90">
                                    진행
                                </button>
                            )}
                            {order.status === "running" && (
                                <button onClick={() => handleStatusChange("completed")}
                                    className="rounded-lg bg-success px-4 py-2 text-[14px] font-medium text-white hover:opacity-90">
                                    종료
                                </button>
                            )}
                            {canEdit && (
                                <button onClick={handleSave} disabled={saving}
                                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {saving ? "저장 중..." : "저장"}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {logModal && (
                <ParticipationLogModal
                    endpoint={logModal.endpoint}
                    title={logModal.title}
                    subtitle={logModal.subtitle}
                    showMedia={logModal.showMedia}
                    onClose={() => setLogModal(null)}
                />
            )}
        </div>
    );
}

// ─── Hook ───

export function useOrderDetailModal() {
    const [orderId, setOrderId] = useState<number | string | null>(null);
    return {
        orderId,
        openOrderDetail: (id: number | string) => setOrderId(id),
        closeOrderDetail: () => setOrderId(null),
    };
}
