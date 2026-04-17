"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type FieldValue = {
    id: number;
    orderId: number;
    fieldKey: string;
    fieldValue: string;
    createdAt: string;
};

type OrderDetail = {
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
};

type MediaAllocation = {
    allocationId: number;
    mediaId: number;
    mediaName: string | null;
    mediaCode: string | null;
    weight: number;
    allocatedQuantity: number;
    consumedQuantity: number;
    remainingQuantity: number;
    unitCost: number;
    totalCost: number;
    isActive: number;
};

const STATUS_LABELS: Record<string, string> = {
    pending: "검수 대기",
    running: "진행 중",
    completed: "완료",
    canceled: "취소",
};

const STATUS_STYLES: Record<string, string> = {
    pending: "bg-warning/10 text-warning",
    running: "bg-info/10 text-info",
    completed: "bg-success/10 text-success",
    canceled: "bg-muted/10 text-muted",
};

export default function OrderDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [allocations, setAllocations] = useState<MediaAllocation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            apiFetch(`/api/v1/hq/orders/${id}`).then((r) => r.json() as Promise<{ data?: OrderDetail }>),
            apiFetch(`/api/v1/hq/orders/${id}/media-summary`).then((r) => r.json() as Promise<{ data?: MediaAllocation[] }>).catch(() => ({ data: [] as MediaAllocation[] })),
        ])
            .then(([orderJson, allocJson]) => {
                if (orderJson.data) setOrder(orderJson.data);
                if (allocJson.data) setAllocations(allocJson.data);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [id]);

    const handleCancel = async () => {
        const reason = prompt("취소 사유를 입력하세요:");
        if (!reason) return;

        try {
            const res = await apiFetch(`/api/v1/hq/orders/${id}/cancel`, {
                method: "POST",
                body: JSON.stringify({ reason }),
            });
            if (res.ok) {
                const json = await res.json() as { data?: OrderDetail };
                if (json.data) setOrder((prev) => prev ? { ...prev, ...json.data } : prev);
            } else {
                const json = await res.json() as { error?: { message?: string } };
                alert(json.error?.message ?? "취소에 실패했습니다");
            }
        } catch {
            alert("취소 요청 중 오류가 발생했습니다");
        }
    };

    const handleStatusChange = async (status: "running" | "completed") => {
        const label = status === "running" ? "승인" : "완료";
        if (!confirm(`이 주문을 '${label}' 상태로 변경하시겠습니까?`)) return;

        try {
            const res = await apiFetch(`/api/v1/hq/orders/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
            });
            if (res.ok) {
                const json = await res.json() as { data?: OrderDetail };
                if (json.data) setOrder((prev) => prev ? { ...prev, ...json.data } : prev);
            } else {
                const json = await res.json() as { error?: { message?: string } };
                alert(json.error?.message ?? "상태 변경에 실패했습니다");
            }
        } catch {
            alert("상태 변경 중 오류가 발생했습니다");
        }
    };

    const formatDate = (iso: string | null) => {
        if (!iso) return "-";
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    };

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center bg-background">
                <p className="text-[14px] text-muted">주문을 찾을 수 없습니다</p>
                <Link href="/orders" className="mt-4 text-[14px] text-primary hover:underline">목록으로 돌아가기</Link>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Link href="/orders" className="rounded-lg border border-border px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">
                        ← 목록
                    </Link>
                    <div>
                        <h1 className="text-2xl text-heading">주문 #{order.id}</h1>
                        <p className="mt-1 text-[14px] text-foreground-secondary">주문 상세 정보</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {order.status === "pending" && (
                        <button onClick={() => handleStatusChange("running")}
                            className="rounded-lg bg-info px-4 py-2.5 text-[14px] font-medium text-white hover:opacity-90">
                            승인
                        </button>
                    )}
                    {order.status === "running" && (
                        <button onClick={() => handleStatusChange("completed")}
                            className="rounded-lg bg-success px-4 py-2.5 text-[14px] font-medium text-white hover:opacity-90">
                            완료 처리
                        </button>
                    )}
                    {(order.status === "pending" || order.status === "running") && (
                        <button onClick={handleCancel}
                            className="rounded-lg border border-error px-4 py-2.5 text-[14px] font-medium text-error hover:bg-error/5">
                            주문 취소
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* 기본 정보 */}
                <div className="rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-4 text-[15px] font-medium text-heading">기본 정보</h2>
                    <dl className="space-y-3 text-[14px]">
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">상태</dt>
                            <dd>
                                <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[order.status] ?? ""}`}>
                                    {STATUS_LABELS[order.status] ?? order.status}
                                </span>
                            </dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">트랙</dt>
                            <dd className="text-foreground">{order.track}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">상품</dt>
                            <dd className="text-foreground">
                                {order.productTitle ?? `#${order.productId}`}
                                {order.productType && (
                                    <span className="ml-1.5 text-[14px] text-muted">{order.productType}</span>
                                )}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">총판</dt>
                            <dd className="text-foreground">{order.distributorName ?? `#${order.distributorId}`}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">클라이언트</dt>
                            <dd className="text-foreground">{order.clientName ?? order.clientId}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">생성자</dt>
                            <dd className="text-foreground">{order.createdBy}</dd>
                        </div>
                    </dl>
                </div>

                {/* 결제 정보 */}
                <div className="rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-4 text-[15px] font-medium text-heading">결제 정보</h2>
                    <dl className="space-y-3 text-[14px]">
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">수량</dt>
                            <dd className="tabular-nums font-medium text-heading">{order.quantity.toLocaleString()}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">단가</dt>
                            <dd className="tabular-nums text-foreground">{order.unitPrice.toLocaleString()}원</dd>
                        </div>
                        <div className="flex items-center justify-between border-t border-border-light pt-3">
                            <dt className="font-medium text-heading">총액</dt>
                            <dd className="tabular-nums font-medium text-heading">{order.totalPrice.toLocaleString()}원</dd>
                        </div>
                    </dl>
                </div>

                {/* 일시 정보 */}
                <div className="rounded-xl border border-border bg-background p-5">
                    <h2 className="mb-4 text-[15px] font-medium text-heading">일시</h2>
                    <dl className="space-y-3 text-[14px]">
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">생성일</dt>
                            <dd className="tabular-nums text-foreground">{formatDate(order.createdAt)}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="text-foreground-secondary">수정일</dt>
                            <dd className="tabular-nums text-foreground">{formatDate(order.updatedAt)}</dd>
                        </div>
                        {order.completedAt && (
                            <div className="flex items-center justify-between">
                                <dt className="text-foreground-secondary">완료일</dt>
                                <dd className="tabular-nums text-foreground">{formatDate(order.completedAt)}</dd>
                            </div>
                        )}
                        {order.canceledAt && (
                            <div className="flex items-center justify-between">
                                <dt className="text-foreground-secondary">취소일</dt>
                                <dd className="tabular-nums text-foreground">{formatDate(order.canceledAt)}</dd>
                            </div>
                        )}
                        {order.cancelReason && (
                            <div className="flex items-center justify-between">
                                <dt className="text-foreground-secondary">취소 사유</dt>
                                <dd className="text-error">{order.cancelReason}</dd>
                            </div>
                        )}
                    </dl>
                </div>

                {/* 동적 필드값 */}
                {order.fieldValues.length > 0 && (
                    <div className="rounded-xl border border-border bg-background p-5">
                        <h2 className="mb-4 text-[15px] font-medium text-heading">입력 필드</h2>
                        <dl className="space-y-3 text-[14px]">
                            {order.fieldValues.map((fv) => (
                                <div key={fv.id} className="flex items-start justify-between">
                                    <dt className="text-foreground-secondary">{fv.fieldKey}</dt>
                                    <dd className="ml-4 max-w-[60%] text-right text-foreground break-words">{fv.fieldValue}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                )}
            </div>

            {/* 세부 주문서 (매체별 allocation) */}
            <div className="mt-5 rounded-xl border border-border bg-background p-5">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-[15px] font-medium text-heading">세부 주문서 (매체별)</h2>
                        <p className="mt-1 text-[13px] text-muted">주문 생성 시 가중치에 따라 매체로 분배된 개별 주문서입니다. 정산 기준은 참여 시점의 단가 스냅샷.</p>
                    </div>
                    {allocations.length > 0 && (
                        <div className="text-right text-[13px] tabular-nums text-muted">
                            <div>합계 수량 <span className="font-semibold text-heading">{allocations.reduce((a, r) => a + r.allocatedQuantity, 0).toLocaleString()}</span></div>
                            <div>소진 <span className="font-semibold text-heading">{allocations.reduce((a, r) => a + r.consumedQuantity, 0).toLocaleString()}</span></div>
                            <div>비용 <span className="font-semibold text-heading">{allocations.reduce((a, r) => a + r.totalCost, 0).toLocaleString()}</span>원</div>
                        </div>
                    )}
                </div>

                {allocations.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-8 text-center text-[14px] text-muted">
                        생성된 세부 주문서가 없습니다.
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-border">
                        <table className="w-full min-w-[720px] text-[14px]">
                            <thead className="border-b border-border bg-background-secondary text-[13px] text-foreground-secondary">
                                <tr>
                                    <th className="px-4 py-3 text-left">매체</th>
                                    <th className="px-4 py-3 text-right">가중치</th>
                                    <th className="px-4 py-3 text-right">할당</th>
                                    <th className="px-4 py-3 text-right">소진</th>
                                    <th className="px-4 py-3 text-right">잔여</th>
                                    <th className="px-4 py-3 text-right">단가</th>
                                    <th className="px-4 py-3 text-right">누적 비용</th>
                                    <th className="px-4 py-3 text-center">상태</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allocations.map((a) => {
                                    const pct = a.allocatedQuantity > 0 ? Math.round((a.consumedQuantity / a.allocatedQuantity) * 100) : 0;
                                    return (
                                        <tr key={a.allocationId} className="border-b border-border last:border-0 hover:bg-background-secondary/40">
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-heading">{a.mediaName ?? `#${a.mediaId}`}</div>
                                                {a.mediaCode && <div className="text-[12px] font-mono text-muted">{a.mediaCode}</div>}
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums">{a.weight}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{a.allocatedQuantity.toLocaleString()}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">
                                                <div>{a.consumedQuantity.toLocaleString()}</div>
                                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-background-secondary">
                                                    <div className="h-full bg-primary transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                                                </div>
                                                <div className="mt-0.5 text-[11px] text-muted">{pct}%</div>
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums">{a.remainingQuantity.toLocaleString()}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{a.unitCost.toLocaleString()}원</td>
                                            <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{a.totalCost.toLocaleString()}원</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`rounded px-2 py-0.5 text-[12px] font-medium ${
                                                    a.isActive ? "bg-success/10 text-success" : "bg-muted/20 text-muted"
                                                }`}>
                                                    {a.isActive ? "활성" : a.remainingQuantity === 0 ? "소진" : "중지"}
                                                </span>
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
    );
}
