"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { apiFetch } from "@/lib/utils/api-client";
import { AuthedImage } from "@/components/common/ImageUploadField";
import { formatAddressDisplay } from "@/components/common/AddressSearchInline";
import { parseMissionOptions, getMissionOption } from "@/lib/catalogs/mission-options";
import { parseTags } from "@/components/common/TagsInput";
import { evaluateCondition } from "@/lib/utils/field-condition";

const STATUS_LABELS: Record<string, string> = {
    pending: "대기", reserved: "예약", running: "진행", completed: "종료", canceled: "취소", refunded: "환불",
};
const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning", reserved: "bg-primary/10 text-primary",
    running: "bg-info/10 text-info", completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted", refunded: "bg-error/10 text-error",
};

type FieldValue = { fieldKey: string; fieldValue: string };
type FieldDef = { fieldKey: string; fieldType: string; label: string; conditionJson?: string | null; groupId?: number | null };
type FieldGroup = { id: number; code: string; name: string; isSystem: number; sortOrder: number };
type Order = {
    id: number; productTitle: string | null; productType: string | null;
    quantity: number; unitPrice: number; totalPrice: number;
    status: string; createdAt: string; updatedAt: string;
    completedAt: string | null; canceledAt: string | null; cancelReason: string | null;
    fieldValues: FieldValue[]; fieldDefs?: FieldDef[]; fieldGroups?: FieldGroup[];
};

export default function ClientOrderDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiFetch(`/api/v1/client/orders/${id}`)
            .then((r) => r.json() as Promise<{ data?: Order }>)
            .then((json) => { if (json.data) setOrder(json.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [id]);

    const handleCancel = async () => {
        const reason = prompt("취소 사유를 입력하세요:");
        if (!reason) return;
        const res = await apiFetch(`/api/v1/client/orders/${id}/cancel`, {
            method: "POST",
            body: JSON.stringify({ reason }),
        });
        if (res.ok) {
            const json = await res.json() as { data?: Order };
            if (json.data) setOrder((prev) => prev ? { ...prev, ...json.data } : prev);
        } else {
            const json = await res.json() as { error?: { message: string } };
            alert(json.error?.message ?? "취소에 실패했습니다");
        }
    };

    const formatDate = (iso: string | null) => {
        if (!iso) return "-";
        return new Date(iso).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    };

    if (loading) return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    if (!order) return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center bg-background"><p className="text-[14px] text-muted">주문을 찾을 수 없습니다</p><Link href="/orders" className="mt-3 text-[14px] text-primary hover:underline">목록으로</Link></div>;

    const fieldDefMap: Record<string, FieldDef> = {};
    for (const d of order.fieldDefs ?? []) fieldDefMap[d.fieldKey] = d;

    // 현재 입력값 기반 조건부 노출 평가
    const valuesByKey: Record<string, string> = {};
    for (const fv of order.fieldValues) valuesByKey[fv.fieldKey] = fv.fieldValue;

    // 필드 그룹핑
    const groups = (order.fieldGroups ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder);
    const fieldsByGroupId = new Map<number | "null", FieldValue[]>();
    for (const fv of order.fieldValues) {
        const def = fieldDefMap[fv.fieldKey];
        // 조건부 노출 false → 상세에서도 숨김
        if (!evaluateCondition(def?.conditionJson ?? null, valuesByKey)) continue;
        const gid = def?.groupId ?? "null";
        if (!fieldsByGroupId.has(gid)) fieldsByGroupId.set(gid, []);
        fieldsByGroupId.get(gid)!.push(fv);
    }
    // 그룹이 없는 필드는 가상 "기타" 그룹으로
    const renderGroups = [
        ...groups.map((g) => ({ ...g, fields: fieldsByGroupId.get(g.id) ?? [] })),
        ...(fieldsByGroupId.get("null") ? [{ id: -1, code: "other", name: "기타", isSystem: 0, sortOrder: 999, fields: fieldsByGroupId.get("null") ?? [] }] : []),
    ].filter((g) => g.fields.length > 0);

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <div className="mb-2 flex items-center gap-2 text-[14px] text-muted">
                    <Link href="/orders" className="hover:text-foreground">주문내역</Link>
                    <span>/</span>
                    <span className="text-foreground">#{order.id}</span>
                </div>
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl text-heading">{order.productTitle ?? `주문 #${order.id}`}</h1>
                    <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[order.status] ?? ""}`}>
                        {STATUS_LABELS[order.status] ?? order.status}
                    </span>
                </div>
            </div>

            <div className="mx-auto max-w-3xl space-y-5">
                <div className="rounded-xl border border-border bg-background p-6">
                    <h2 className="mb-4 text-[17px] font-semibold text-heading">결제 정보</h2>
                    <dl className="space-y-3 text-[15px]">
                        <div className="flex justify-between"><dt className="text-foreground-secondary">단가</dt><dd className="tabular-nums text-foreground">{order.unitPrice.toLocaleString()}원</dd></div>
                        <div className="flex justify-between"><dt className="text-foreground-secondary">수량</dt><dd className="tabular-nums text-foreground">{order.quantity.toLocaleString()}건</dd></div>
                        <div className="flex justify-between border-t border-border pt-3"><dt className="text-[16px] font-medium text-heading">총액</dt><dd className="tabular-nums text-[17px] font-semibold text-heading">{order.totalPrice.toLocaleString()}원</dd></div>
                    </dl>
                </div>

                {renderGroups.length > 0 && renderGroups.map((g) => (
                    <div key={g.code} className="rounded-xl border border-border bg-background p-6">
                        <h2 className="mb-4 text-[17px] font-semibold text-heading">{g.name}</h2>
                        <dl className="divide-y divide-border">
                            {g.fields.map((fv) => {
                                const def = fieldDefMap[fv.fieldKey];
                                const label = def?.label ?? fv.fieldKey;
                                const type = def?.fieldType ?? "TEXT";
                                return (
                                    <div key={fv.fieldKey} className="grid grid-cols-[140px_1fr] gap-4 py-3 text-[15px]">
                                        <dt className="text-foreground-secondary">{label}</dt>
                                        <dd className="min-w-0 text-foreground"><FieldValueDisplay type={type} value={fv.fieldValue} /></dd>
                                    </div>
                                );
                            })}
                        </dl>
                    </div>
                ))}

                <div className="rounded-xl border border-border bg-background p-6">
                    <h2 className="mb-4 text-[17px] font-semibold text-heading">일시</h2>
                    <dl className="space-y-3 text-[15px]">
                        <div className="flex justify-between"><dt className="text-foreground-secondary">주문일</dt><dd className="tabular-nums text-foreground">{formatDate(order.createdAt)}</dd></div>
                        {order.completedAt && <div className="flex justify-between"><dt className="text-foreground-secondary">완료일</dt><dd className="tabular-nums text-foreground">{formatDate(order.completedAt)}</dd></div>}
                        {order.canceledAt && <div className="flex justify-between"><dt className="text-foreground-secondary">취소일</dt><dd className="tabular-nums text-foreground">{formatDate(order.canceledAt)}</dd></div>}
                        {order.cancelReason && <div className="flex justify-between"><dt className="text-foreground-secondary">취소 사유</dt><dd className="text-error">{order.cancelReason}</dd></div>}
                    </dl>
                </div>

                {(order.status === "pending" || order.status === "reserved") && (
                    <button onClick={handleCancel}
                        className="w-full rounded-lg border border-error/30 py-3 text-[15px] font-medium text-error hover:bg-error/5">
                        주문 취소
                    </button>
                )}
            </div>
        </div>
    );
}

function FieldValueDisplay({ type, value }: { type: string; value: string }) {
    const trimmed = (value ?? "").trim();
    if (!trimmed) return <span className="text-muted">-</span>;

    if (type === "IMAGE") {
        let keys: string[] = [];
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) keys = parsed.filter((v): v is string => typeof v === "string");
        } catch { keys = [trimmed]; }
        if (keys.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {keys.map((k) => (
                    <div key={k} className="aspect-square overflow-hidden rounded-lg border border-border bg-background-secondary">
                        <AuthedImage src={`/api/v1/client/order-files?key=${encodeURIComponent(k)}`} className="h-full w-full object-cover" />
                    </div>
                ))}
            </div>
        );
    }

    if (type === "ADDRESS") {
        return <span className="break-words">{formatAddressDisplay(trimmed) || "-"}</span>;
    }

    if (type === "MISSION_OPTIONS") {
        const codes = parseMissionOptions(trimmed);
        if (codes.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="flex flex-wrap gap-1.5">
                {codes.map((c) => {
                    const opt = getMissionOption(c);
                    if (!opt) return null;
                    return (
                        <span key={c} title={opt.desc}
                            className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-0.5 text-[13px] text-primary">
                            <span>{opt.icon}</span><span className="font-medium">{opt.label}</span>
                        </span>
                    );
                })}
            </div>
        );
    }

    if (type === "TAGS" || type === "MULTI_SELECT") {
        let labels: string[] = type === "TAGS" ? parseTags(trimmed) : [];
        if (type === "MULTI_SELECT") {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) labels = parsed.filter((v): v is string => typeof v === "string");
            } catch { labels = trimmed.split(",").map((s) => s.trim()).filter(Boolean); }
        }
        if (labels.length === 0) return <span className="text-muted">-</span>;
        return (
            <div className="flex flex-wrap gap-1.5">
                {labels.map((l, i) => (
                    <span key={`${l}-${i}`} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[13px] text-primary">{l}</span>
                ))}
            </div>
        );
    }

    if (type === "TEXTAREA") return <span className="whitespace-pre-wrap break-words">{trimmed}</span>;
    if (type === "URL") return <a href={trimmed} target="_blank" rel="noreferrer" className="break-all text-primary hover:underline">{trimmed}</a>;

    // Fallback — 값이 JSON 배열 형태면 칩으로 표시 (타입 미스매치 보정)
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        let parsed: unknown = null;
        try { parsed = JSON.parse(trimmed); } catch { /* invalid JSON */ }

        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((v) => typeof v === "string")) {
            return (
                <div className="flex flex-wrap gap-1.5">
                    {(parsed as string[]).map((l, i) => (
                        <span key={`${l}-${i}`} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[13px] text-primary">{l}</span>
                    ))}
                </div>
            );
        }
    }

    return <span className="break-words">{trimmed}</span>;
}
