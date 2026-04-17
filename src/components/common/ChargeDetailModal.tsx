"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    pending: { label: "대기", className: "bg-warning/10 text-warning" },
    processing: { label: "처리중", className: "bg-primary/10 text-primary" },
    approved: { label: "승인", className: "bg-success/10 text-success" },
    canceled: { label: "취소", className: "bg-error/10 text-error" },
    refunded: { label: "환불", className: "bg-muted/10 text-muted" },
};

const ACTION_LABELS: Record<string, string> = {
    created: "요청 생성",
    payment_confirmed: "입금 확인",
    payment_confirm_reset: "입금 리셋",
    invoice_issued: "계산서 발행",
    invoice_issue_reset: "계산서 리셋",
    approved: "최종 승인",
    approval_reset: "승인 리셋",
    canceled: "취소",
    refunded: "환불",
};

type Log = {
    id: string;
    action: string;
    performedBy: string;
    detail: string | null;
    createdAt: string;
};

type Charge = {
    id: string;
    clientId: string;
    clientType: string;
    clientName: string | null;
    supplyAmount: number;
    vatAmount: number;
    totalAmount: number;
    status: string;
    paymentConfirmed: number;
    paymentConfirmedBy: string | null;
    paymentConfirmedAt: string | null;
    invoiceIssued: number;
    invoiceIssuedBy: string | null;
    invoiceIssuedAt: string | null;
    invoiceId: string | null;
    approved: number;
    approvedBy: string | null;
    approvedAt: string | null;
    memo: string | null;
    canceledAt: string | null;
    canceledBy: string | null;
    cancelReason: string | null;
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    logs?: Log[];
};

type Props = {
    chargeId: string | null;
    onClose: () => void;
    onUpdated?: () => void;
    apiPrefix?: string;
    /** true → 3-Check/액션 숨기고 읽기 전용 간소화 뷰 */
    readOnly?: boolean;
};

export function useChargeDetailModal() {
    const [chargeId, setChargeId] = useState<string | null>(null);
    return {
        chargeId,
        openChargeDetail: (id: string) => setChargeId(id),
        closeChargeDetail: () => setChargeId(null),
    };
}

export function ChargeDetailModal({ chargeId, onClose, onUpdated, apiPrefix = "/api/v1/hq", readOnly = false }: Props) {
    const [charge, setCharge] = useState<Charge | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState("");
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");

    const fetchCharge = useCallback(async () => {
        if (!chargeId) return;
        setLoading(true);
        try {
            const res = await apiFetch(`${apiPrefix}/charges/${chargeId}`);
            const json = await res.json() as { data?: Charge };
            if (json.data) setCharge(json.data);
        } catch (e) {
            console.error("충전 상세 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [chargeId, apiPrefix]);

    useEffect(() => { fetchCharge(); }, [fetchCharge]);

    if (!chargeId) return null;

    const handleAction = async (action: string, body: Record<string, unknown> = {}) => {
        setActionLoading(action);
        try {
            const res = await apiFetch(`${apiPrefix}/charges/${chargeId}/${action}`, {
                method: "PUT",
                body: JSON.stringify(body),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "처리에 실패했습니다");
                return;
            }
            await fetchCharge();
            onUpdated?.();
        } catch {
            alert("네트워크 오류");
        } finally {
            setActionLoading("");
        }
    };

    const handleCancel = async () => {
        if (!cancelReason.trim()) return;
        await handleAction("cancel", { reason: cancelReason });
        setCancelOpen(false);
        setCancelReason("");
    };

    const handleDelete = async () => {
        if (!confirm("이 충전 요청을 삭제하시겠습니까?")) return;
        setActionLoading("delete");
        try {
            const res = await apiFetch(`${apiPrefix}/charges/${chargeId}`, { method: "DELETE" });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "삭제에 실패했습니다");
                return;
            }
            onUpdated?.();
            onClose();
        } catch { alert("네트워크 오류"); }
        finally { setActionLoading(""); }
    };

    const formatAmount = (n: number) => n.toLocaleString("ko-KR") + "원";
    const formatDateTime = (d: string | null) => {
        if (!d) return "-";
        const dt = new Date(d);
        const yy = String(dt.getFullYear()).slice(2);
        const mm = String(dt.getMonth() + 1).padStart(2, "0");
        const dd = String(dt.getDate()).padStart(2, "0");
        const hh = String(dt.getHours()).padStart(2, "0");
        const mi = String(dt.getMinutes()).padStart(2, "0");
        return `${yy}.${mm}.${dd} ${hh}:${mi}`;
    };

    const st = charge ? STATUS_LABELS[charge.status] ?? { label: charge.status, className: "bg-muted/10 text-muted" } : null;
    const canProcess = charge ? charge.status !== "canceled" && charge.status !== "refunded" : false;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className={`relative z-10 flex max-h-[90vh] w-[calc(100%-2rem)] flex-col rounded-xl border border-border bg-background shadow-xl ${readOnly ? "max-w-lg" : "max-w-4xl"}`}>
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-medium text-heading">충전 요청 상세</h2>
                        {st && <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${st.className}`}>{st.label}</span>}
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* 본문 */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-muted">로딩 중...</p>
                        </div>
                    ) : !charge ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-error">충전 요청을 찾을 수 없습니다</p>
                        </div>
                    ) : readOnly ? (
                        /* ═══ 읽기 전용 간소화 뷰 ═══ */
                        <div className="rounded-lg border border-border-light p-5">
                            <div className="grid grid-cols-1 gap-y-3 gap-x-8 text-[14px] sm:grid-cols-2">
                                <div>
                                    <p className="text-muted">요청 ID</p>
                                    <p className="mt-0.5 font-mono text-[13px] text-foreground">{charge.id}</p>
                                </div>
                                <div>
                                    <p className="text-muted">클라이언트</p>
                                    <p className="mt-0.5 text-foreground">
                                        {charge.clientName ?? charge.clientId}
                                        <span className="ml-1 text-muted">({charge.clientType === "distributor" ? "총판" : "클라이언트"})</span>
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted">공급가액</p>
                                    <p className="mt-0.5 tabular-nums text-foreground">{formatAmount(charge.supplyAmount)}</p>
                                </div>
                                <div>
                                    <p className="text-muted">부가세 (10%)</p>
                                    <p className="mt-0.5 tabular-nums text-foreground">{formatAmount(charge.vatAmount)}</p>
                                </div>
                                <div>
                                    <p className="text-muted">합계 금액</p>
                                    <p className="mt-0.5 tabular-nums text-lg font-medium text-heading">{formatAmount(charge.totalAmount)}</p>
                                </div>
                                <div>
                                    <p className="text-muted">요청일시</p>
                                    <p className="mt-0.5 tabular-nums text-foreground">{formatDateTime(charge.createdAt)}</p>
                                    <p className="mt-2 text-muted">승인일시</p>
                                    <p className="mt-0.5 tabular-nums text-foreground">{charge.approvedAt ? formatDateTime(charge.approvedAt) : "-"}</p>
                                </div>
                                {charge.memo && (
                                    <div className="sm:col-span-2">
                                        <p className="text-muted">메모</p>
                                        <p className="mt-0.5 text-foreground">{charge.memo}</p>
                                    </div>
                                )}
                                {charge.cancelReason && (
                                    <div className="sm:col-span-2">
                                        <p className="text-muted">취소 사유</p>
                                        <p className="mt-0.5 text-error">{charge.cancelReason}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                            {/* 좌측: 요청 정보 + 3-Check */}
                            <div className="lg:col-span-2 space-y-5">
                                {/* 요청 정보 */}
                                <div className="rounded-lg border border-border-light p-5">
                                    <h3 className="mb-3 text-[14px] font-medium text-heading">요청 정보</h3>
                                    <div className="grid grid-cols-1 gap-y-3 gap-x-8 text-[14px] sm:grid-cols-2">
                                        <div>
                                            <p className="text-muted">요청 ID</p>
                                            <p className="mt-0.5 font-mono text-[13px] text-foreground">{charge.id}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted">클라이언트</p>
                                            <p className="mt-0.5 text-foreground">
                                                {charge.clientName ?? charge.clientId}
                                                <span className="ml-1 text-muted">({charge.clientType === "distributor" ? "총판" : "클라이언트"})</span>
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted">공급가액</p>
                                            <p className="mt-0.5 tabular-nums text-foreground">{formatAmount(charge.supplyAmount)}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted">부가세 (10%)</p>
                                            <p className="mt-0.5 tabular-nums text-foreground">{formatAmount(charge.vatAmount)}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted">합계 금액</p>
                                            <p className="mt-0.5 tabular-nums text-lg font-medium text-heading">{formatAmount(charge.totalAmount)}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted">요청일시</p>
                                            <p className="mt-0.5 tabular-nums text-foreground">{formatDateTime(charge.createdAt)}</p>
                                        </div>
                                        {charge.memo && (
                                            <div className="sm:col-span-2">
                                                <p className="text-muted">메모</p>
                                                <p className="mt-0.5 text-foreground">{charge.memo}</p>
                                            </div>
                                        )}
                                        {charge.cancelReason && (
                                            <div className="sm:col-span-2">
                                                <p className="text-muted">취소 사유</p>
                                                <p className="mt-0.5 text-error">{charge.cancelReason}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* 3-Check */}
                                <div className="rounded-lg border border-border-light p-5">
                                    <h3 className="mb-3 text-[14px] font-medium text-heading">3-Check 처리</h3>
                                    <div className="space-y-3">
                                        {[
                                            { num: 1, label: "승인", checked: charge.approved, at: charge.approvedAt, by: charge.approvedBy, action: "approve", resetAction: "reset-approval", body: { approved: true } },
                                            { num: 2, label: "입금 확인", checked: charge.paymentConfirmed, at: charge.paymentConfirmedAt, by: charge.paymentConfirmedBy, action: "payment-confirm", resetAction: "reset-payment", body: { confirmed: true } },
                                            { num: 3, label: "계산서 발행", checked: charge.invoiceIssued, at: charge.invoiceIssuedAt, by: charge.invoiceIssuedBy, action: "invoice-issue", resetAction: "reset-invoice", body: { invoiceId: `INV-${Date.now()}` } },
                                        ].map((step) => (
                                            <div key={step.num} className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold ${step.checked ? "bg-success/10 text-success" : "bg-background-secondary text-muted"}`}>{step.num}</div>
                                                    <div>
                                                        <p className="text-[14px] font-medium text-foreground">{step.label}</p>
                                                        {step.at && <p className="text-[12px] text-muted">{formatDateTime(step.at)} · {step.by}</p>}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {canProcess && !step.checked ? (
                                                        <button onClick={() => handleAction(step.action, step.body)} disabled={!!actionLoading}
                                                            className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                                            {actionLoading === step.action ? "처리중..." : step.label}
                                                        </button>
                                                    ) : step.checked ? (
                                                        <>
                                                            <span className="text-[13px] font-semibold text-success">완료</span>
                                                            {(canProcess || charge.status === "approved") && (
                                                                <button onClick={() => { if (confirm(`${step.label}을 리셋하시겠습니까?`)) handleAction(step.resetAction); }}
                                                                    disabled={!!actionLoading}
                                                                    className="rounded px-2 py-1 text-[13px] text-muted hover:bg-error/10 hover:text-error disabled:opacity-40">
                                                                    {actionLoading === step.resetAction ? "..." : "리셋"}
                                                                </button>
                                                            )}
                                                        </>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* 취소 + 삭제 */}
                                    {(canProcess || charge.status === "approved") && (
                                        <div className="mt-3 flex items-center gap-4 border-t border-border pt-3">
                                            {canProcess && (
                                                <>
                                                    {!cancelOpen ? (
                                                        <button onClick={() => setCancelOpen(true)} className="text-[13px] text-error hover:underline">취소</button>
                                                    ) : (
                                                        <div className="flex flex-1 items-end gap-3">
                                                            <div className="flex-1">
                                                                <label className="mb-1 block text-[13px] text-muted">취소 사유</label>
                                                                <input type="text" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)}
                                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" placeholder="취소 사유를 입력하세요" />
                                                            </div>
                                                            <button onClick={handleCancel} disabled={!!actionLoading || !cancelReason.trim()}
                                                                className="rounded-lg bg-error px-3 py-2 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50">
                                                                {actionLoading === "cancel" ? "처리중..." : "취소 확정"}
                                                            </button>
                                                            <button onClick={() => { setCancelOpen(false); setCancelReason(""); }}
                                                                className="rounded-lg border border-border px-3 py-2 text-[13px] text-foreground hover:bg-background-secondary">닫기</button>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                            {!charge.approved && !cancelOpen && (
                                                <button onClick={handleDelete} disabled={!!actionLoading}
                                                    className="text-[13px] text-muted hover:text-error hover:underline disabled:opacity-40">삭제</button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 우측: 처리 로그 */}
                            <div className="rounded-lg border border-border-light p-5">
                                <h3 className="mb-3 text-[14px] font-medium text-heading">처리 이력</h3>
                                {(charge.logs ?? []).length === 0 ? (
                                    <p className="text-[14px] text-muted">처리 이력이 없습니다</p>
                                ) : (
                                    <div className="space-y-0">
                                        {(charge.logs ?? []).map((log, i) => (
                                            <div key={log.id} className="relative flex gap-3 pb-4">
                                                {i < (charge.logs?.length ?? 0) - 1 && (
                                                    <div className="absolute left-[7px] top-5 h-full w-px bg-border" />
                                                )}
                                                <div className="relative z-10 mt-1.5 h-[15px] w-[15px] flex-shrink-0 rounded-full border-2 border-primary bg-background" />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[14px] font-medium text-foreground">{ACTION_LABELS[log.action] ?? log.action}</p>
                                                    <p className="text-[12px] text-muted">{formatDateTime(log.createdAt)} · {log.performedBy}</p>
                                                    {log.detail && <p className="mt-0.5 text-[12px] text-foreground-secondary">{log.detail}</p>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
