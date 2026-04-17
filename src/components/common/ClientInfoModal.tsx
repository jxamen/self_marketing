"use client";

import { useState, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

// ─── 타입 ───

type MemberInfo = {
    id: number;
    email: string;
    name: string;
    role: string;
    status: string;
    distributorId: number | null;
    createdAt: string;
};

type OrderSummary = {
    total: number;
    pending: number;
    running: number;
    completed: number;
    canceled: number;
    totalAmount: number;
};

type BalanceInfo = {
    available: number;
    totalCharged: number;
    totalUsed: number;
    totalRefunded: number;
};

export type ClientModalData = {
    type: "distributor" | "client";
    id: string | number;
    name: string;
    member: MemberInfo | null;
    summary: OrderSummary;
    balance: BalanceInfo | null;
    loading: boolean;
};

type Order = { status: string; totalPrice: number };

const STATUS_LABELS: Record<string, string> = {
    pending: "대기",
    reserved: "예약",
    running: "진행",
    completed: "종료",
    canceled: "취소",
    refunded: "환불",
};

const ROLE_LABELS: Record<string, string> = {
    hq_admin: "본사 관리자",
    hq_ops: "본사 운영자",
    finance_ops: "재무 담당자",
    rv_ops: "리뷰어 매니저",
    ds_admin: "총판 관리자",
    client: "클라이언트",
    end_user: "참여자",
    media_user: "매체 사용자",
    reviewer: "리뷰어",
};

const MEMBER_STATUS_LABELS: Record<string, string> = {
    active: "활성",
    pending_verification: "인증 대기",
    suspended: "정지",
    blocked: "차단",
};

// ─── 모달 컴포넌트 ───

export function ClientInfoModal({ data, onClose }: { data: ClientModalData; onClose: () => void }) {
    const isClient = data.type === "client";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
            <div className="fixed inset-0 bg-black/40" />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-background shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                        <h3 className="text-[15px] font-medium text-heading">{data.name}</h3>
                        <p className="text-[14px] text-muted">
                            {isClient ? "클라이언트" : "총판"} · ID {data.id}
                        </p>
                    </div>
                    <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                </div>

                {data.loading ? (
                    <div className="px-5 py-8 text-center text-[14px] text-muted">로딩 중...</div>
                ) : (
                    <div className="px-5 py-4 space-y-4">
                        {/* 회원 정보 */}
                        {data.member && (
                            <div>
                                <p className="mb-2 text-[14px] font-medium text-foreground-secondary">회원 정보</p>
                                <dl className="space-y-1.5 text-[14px]">
                                    <div className="flex justify-between">
                                        <dt className="text-muted">이메일</dt>
                                        <dd className="text-foreground">{data.member.email}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-muted">역할</dt>
                                        <dd className="text-foreground">{ROLE_LABELS[data.member.role] ?? data.member.role}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-muted">상태</dt>
                                        <dd className="text-foreground">{MEMBER_STATUS_LABELS[data.member.status] ?? data.member.status}</dd>
                                    </div>
                                </dl>
                            </div>
                        )}

                        {/* 주문 요약 */}
                        <div>
                            <p className="mb-2 text-[14px] font-medium text-foreground-secondary">주문 현황</p>
                            <div className="grid grid-cols-5 gap-2 text-center">
                                {(["total", "pending", "running", "completed", "canceled"] as const).map((key) => (
                                    <div key={key} className="rounded-lg bg-background-secondary px-2 py-2">
                                        <div className="tabular-nums text-[14px] font-medium text-heading">{data.summary[key]}</div>
                                        <div className="text-[10px] text-muted">
                                            {key === "total" ? "전체" : STATUS_LABELS[key]}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-2 flex justify-between rounded-lg bg-background-secondary px-3 py-2 text-[14px]">
                                <span className="text-muted">총 주문액</span>
                                <span className="tabular-nums font-medium text-heading">{data.summary.totalAmount.toLocaleString()}원</span>
                            </div>
                        </div>

                        {/* 잔액 */}
                        {data.balance && (
                            <div>
                                <p className="mb-2 text-[14px] font-medium text-foreground-secondary">크레딧 잔액</p>
                                <dl className="space-y-1.5 text-[14px]">
                                    <div className="flex justify-between">
                                        <dt className="text-muted">사용 가능</dt>
                                        <dd className="tabular-nums font-medium text-heading">{data.balance.available.toLocaleString()}원</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-muted">총 충전</dt>
                                        <dd className="tabular-nums text-foreground">{data.balance.totalCharged.toLocaleString()}원</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-muted">총 사용</dt>
                                        <dd className="tabular-nums text-foreground">{data.balance.totalUsed.toLocaleString()}원</dd>
                                    </div>
                                </dl>
                            </div>
                        )}
                    </div>
                )}

                {/* 바닥 링크 */}
                <div className="flex items-center gap-2 border-t border-border px-5 py-3">
                    <a href={`/orders?${isClient ? `clientId=${data.id}` : `distributorId=${data.id}`}`} target="_blank" rel="noreferrer"
                        className="flex-1 rounded-lg border border-border py-2 text-center text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        주문내역
                    </a>
                    <a href={`/wallet/${data.member?.id ?? data.id}?clientType=${isClient ? "client" : "distributor"}`} target="_blank" rel="noreferrer"
                        className="flex-1 rounded-lg border border-border py-2 text-center text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        포인트 내역
                    </a>
                    <a href={`/members/${data.member?.id ?? data.id}`} target="_blank" rel="noreferrer"
                        className="flex-1 rounded-lg bg-primary py-2 text-center text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                        회원 상세
                    </a>
                </div>
            </div>
        </div>
    );
}

// ─── Hook ───

export function useClientInfoModal() {
    const [modal, setModal] = useState<ClientModalData | null>(null);

    const openModal = useCallback(async (type: "distributor" | "client", id: string | number, name: string) => {
        const initial: ClientModalData = {
            type, id, name,
            member: null,
            summary: { total: 0, pending: 0, running: 0, completed: 0, canceled: 0, totalAmount: 0 },
            balance: null,
            loading: true,
        };
        setModal(initial);

        try {
            const filterKey = type === "client" ? "clientId" : "distributorId";
            const ordersRes = await apiFetch(`/api/v1/hq/orders?${filterKey}=${id}&perPage=100`);
            const ordersJson = await ordersRes.json() as { data?: Order[]; pagination?: { total: number } };

            const allOrders = ordersJson.data ?? [];
            const summary: OrderSummary = {
                total: ordersJson.pagination?.total ?? allOrders.length,
                pending: allOrders.filter((o) => o.status === "pending").length,
                running: allOrders.filter((o) => o.status === "running").length,
                completed: allOrders.filter((o) => o.status === "completed").length,
                canceled: allOrders.filter((o) => o.status === "canceled").length,
                totalAmount: allOrders.reduce((sum, o) => sum + o.totalPrice, 0),
            };

            let member: MemberInfo | null = null;
            if (type === "client") {
                const mRes = await apiFetch(`/api/v1/hq/members/${id}`);
                if (mRes.ok) {
                    const mJson = await mRes.json() as { data?: MemberInfo };
                    member = mJson.data ?? null;
                }
            } else {
                const mRes = await apiFetch(`/api/v1/hq/members?role=ds_admin&distributorId=${id}&perPage=10`);
                if (mRes.ok) {
                    const mJson = await mRes.json() as { data?: MemberInfo[] };
                    const candidates = mJson.data ?? [];
                    member = candidates.find((m) => m.name === name) ?? candidates[0] ?? null;
                }
            }

            let balance: BalanceInfo | null = null;
            const balanceClientType = type === "client" ? "client" : "distributor";
            const balanceId = type === "distributor" && member ? member.id : id;
            const bRes = await apiFetch(`/api/v1/hq/client-balances/${balanceId}?clientType=${balanceClientType}`);
            if (bRes.ok) {
                const bJson = await bRes.json() as { data?: BalanceInfo };
                balance = bJson.data ?? null;
            }

            setModal((prev) => prev ? { ...prev, member, summary, balance, loading: false } : null);
        } catch {
            setModal((prev) => prev ? { ...prev, loading: false } : null);
        }
    }, []);

    const closeModal = useCallback(() => setModal(null), []);

    return { modal, openModal, closeModal };
}
