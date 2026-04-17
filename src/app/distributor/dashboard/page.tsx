"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { DashboardNoticeCard } from "@/components/notice/DashboardNoticeCard";
import { DashboardHqFaqCard } from "@/components/notice/DashboardHqFaqCard";
import { DashboardFaqCard } from "@/components/notice/DashboardFaqCard";

type Order = { id: number; productTitle: string | null; totalPrice: number; status: string; clientName: string | null; createdAt: string };
type Balance = { available: number; totalCharged: number; totalUsed: number };

const STATUS_LABELS: Record<string, string> = { pending: "대기", reserved: "예약", running: "진행", completed: "종료", canceled: "취소", refunded: "환불" };
const STATUS_STYLES: Record<string, string> = { pending: "bg-warning/10 text-warning", reserved: "bg-primary/10 text-primary", running: "bg-info/10 text-info", completed: "bg-success/10 text-success", canceled: "bg-muted/10 text-muted", refunded: "bg-error/10 text-error" };

export default function DistributorDashboardPage() {
    const [balance, setBalance] = useState<Balance | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);

    useEffect(() => {
        Promise.all([
            apiFetch("/api/v1/distributor/wallet?mode=balance").then((r) => r.json() as Promise<{ data?: Balance }>),
            apiFetch("/api/v1/distributor/orders?perPage=5").then((r) => r.json() as Promise<{ data?: Order[] }>),
        ]).then(([bJson, oJson]) => {
            if (bJson.data) setBalance(bJson.data);
            if (oJson.data) setOrders(oJson.data);
        }).catch(() => {});
    }, []);

    const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">대시보드</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">총판 관리 현황을 확인합니다</p>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-foreground-secondary">총판 잔액</p>
                    <p className="mt-1 text-2xl tabular-nums font-semibold text-heading">{balance ? `${balance.available.toLocaleString()}원` : "-"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-foreground-secondary">총 충전</p>
                    <p className="mt-1 text-xl tabular-nums font-semibold text-success">{balance ? `+${balance.totalCharged.toLocaleString()}` : "-"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                    <p className="text-[14px] text-foreground-secondary">총 사용</p>
                    <p className="mt-1 text-xl tabular-nums font-semibold text-error">{balance ? `-${balance.totalUsed.toLocaleString()}` : "-"}</p>
                </div>
                <Link href="/distributor/orders" className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-5 transition-colors hover:border-primary/40">
                    <p className="text-[15px] font-semibold text-primary">주문 관리</p>
                    <p className="mt-1 text-[13px] text-foreground-secondary">전체 보기 →</p>
                </Link>
            </div>

            {/* 본사 공지 + 내 공지 + 본사 FAQ 샘플 */}
            <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <DashboardNoticeCard
                    apiUrl="/api/v1/distributor/hq-notices"
                    title="본사 공지사항"
                    emptyLabel="본사 공지가 없습니다"
                    copyEndpoint="/api/v1/distributor/notices/copy"
                />
                <DashboardNoticeCard
                    apiUrl="/api/v1/distributor/notices"
                    title="내 공지사항 (클라이언트용)"
                    moreHref="/distributor/notices"
                    emptyLabel="작성한 공지가 없습니다"
                />
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <DashboardHqFaqCard />
                <DashboardFaqCard
                    apiUrl="/api/v1/distributor/faqs"
                    title="내 FAQ (클라이언트용)"
                    subtitle="클라이언트에게 노출되는 FAQ입니다"
                    moreHref="/distributor/faqs"
                    emptyLabel="작성한 FAQ가 없습니다"
                    showPublishBadge
                />
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <h2 className="text-[15px] font-semibold text-heading">최근 주문</h2>
                    <Link href="/distributor/orders" className="text-[13px] text-primary hover:underline">전체 보기</Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">상품</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">클라이언트</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">주문일</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {orders.length === 0 ? (
                                <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">주문 내역이 없습니다</td></tr>
                            ) : orders.map((o) => (
                                <tr key={o.id} className="transition-colors hover:bg-background-secondary">
                                    <td className="px-5 py-3 font-medium text-heading">{o.productTitle ?? `#${o.id}`}</td>
                                    <td className="px-4 py-3 text-foreground">{o.clientName ?? "-"}</td>
                                    <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{o.totalPrice.toLocaleString()}원</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>{STATUS_LABELS[o.status] ?? o.status}</span>
                                    </td>
                                    <td className="px-5 py-3 text-center tabular-nums text-foreground">{formatDate(o.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
