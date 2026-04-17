"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type OrderStats = { total: number; pending: number; running: number; completed: number; canceled: number; totalAmount: number };
type SignupDay = { date: string; count: number };
type Campaign = { type: string; active: number; total: number };

type DashboardData = {
    orders: { today: OrderStats; week: OrderStats; month: OrderStats };
    pending: { charges: number; orders: number };
    newSignups: number;
    signupDays: SignupDay[];
    campaigns: Campaign[];
};

const CAMPAIGN_COLORS: Record<string, string> = {
    REWARD: "var(--color-primary)",
    EXPERIENCE: "var(--color-accent-pink)",
    SNS: "var(--color-accent-amber)",
    BLOG_REVIEW: "var(--color-accent-orange)",
};

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [revenuePeriod, setRevenuePeriod] = useState<"today" | "week" | "month">("today");

    useEffect(() => {
        (async () => {
            try {
                const res = await apiFetch("/api/v1/hq/dashboard");
                const json = await res.json() as { data?: DashboardData };
                if (json.data) setData(json.data);
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, []);

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background-secondary">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    const d = data ?? {
        orders: {
            today: { total: 0, pending: 0, running: 0, completed: 0, canceled: 0, totalAmount: 0 },
            week: { total: 0, pending: 0, running: 0, completed: 0, canceled: 0, totalAmount: 0 },
            month: { total: 0, pending: 0, running: 0, completed: 0, canceled: 0, totalAmount: 0 },
        },
        pending: { charges: 0, orders: 0 },
        newSignups: 0,
        signupDays: [],
        campaigns: [],
    };

    const periodLabels = { today: "오늘", week: "이번 주", month: "이번 달" };
    const currentOrders = d.orders[revenuePeriod];
    const fmt = (n: number) => n.toLocaleString("ko-KR") + "원";

    /* ─── 상단 핵심 지표 ─── */
    const keyStats = [
        { label: "신규 주문", value: `${d.orders.today.total}건`, change: `+${d.orders.today.pending} 대기` },
        { label: "진행 중 캠페인", value: `${d.orders.today.running}건`, change: `+${d.orders.today.completed} 완료` },
        { label: "오늘 참여수", value: `${d.orders.today.total}건`, change: "" },
        { label: "신규 가입", value: `${d.newSignups}명`, change: "" },
    ];

    /* ─── 매출/수익 ─── */
    const revenueData = {
        today: { sales: fmt(d.orders.today.totalAmount), cost: fmt(0), profit: fmt(d.orders.today.totalAmount), orders: d.orders.today.total, participants: 0 },
        week: { sales: fmt(d.orders.week.totalAmount), cost: fmt(0), profit: fmt(d.orders.week.totalAmount), orders: d.orders.week.total, participants: 0 },
        month: { sales: fmt(d.orders.month.totalAmount), cost: fmt(0), profit: fmt(d.orders.month.totalAmount), orders: d.orders.month.total, participants: 0 },
    };
    const currentRevenue = revenueData[revenuePeriod];

    /* ─── 매체별 비용/수익 (Phase 2) ─── */
    const mediaCosts = [
        { name: "자체 매체", orders: currentOrders.total, sales: fmt(currentOrders.totalAmount), cost: fmt(0), profit: fmt(currentOrders.totalAmount), margin: "100%" },
    ];

    /* ─── 대기 중 요청 ─── */
    const pendingItems = [
        { label: "충전 요청", count: d.pending.charges, href: "/charge?status=pending", color: "var(--color-accent-teal)" },
        { label: "환급 요청", count: 0, href: "/settlement", color: "var(--color-accent-indigo)" },
        { label: "신규 주문", count: d.pending.orders, href: "/orders?status=pending", color: "var(--color-accent-green)" },
        { label: "리뷰 검수", count: 0, href: "/reviewers", color: "var(--color-accent-orange)" },
    ];

    /* ─── 캠페인 현황 ─── */
    const campaigns = d.campaigns.length > 0
        ? d.campaigns.map((c) => ({ type: c.type, active: c.active, total: c.total, color: CAMPAIGN_COLORS[c.type] ?? "var(--color-muted)" }))
        : [
            { type: "플레이스 퀴즈", active: 0, total: 0, color: "var(--color-primary)" },
            { type: "플레이스 저장", active: 0, total: 0, color: "var(--color-accent-sky)" },
            { type: "쇼핑 방문/찜", active: 0, total: 0, color: "var(--color-accent-amber)" },
        ];

    /* ─── 시간대별 참여수 (Phase 3) ─── */
    const hourlyData = Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 }));
    const maxCount = Math.max(...hourlyData.map((h) => h.count), 1);

    /* ─── 신규 가입 (최근 7일) ─── */
    const signupDays = d.signupDays.length > 0 ? d.signupDays : Array.from({ length: 7 }, () => ({ date: `--`, count: 0 }));
    const maxSignup = Math.max(...signupDays.map((s) => s.count), 1);

    /* ─── 최근 활동 (Phase 2) ─── */
    const recentActivities: { text: string; time: string }[] = [];

    /* ─── 공지사항 ─── */
    const notices = [
        { title: "Phase 1 — 어드민 기반 구축 진행 중", date: "2026-04-12", isNew: true },
        { title: "인증/회원 시스템 구축 완료", date: "2026-04-10", isNew: false },
        { title: "상품 관리 모듈 개발 시작", date: "2026-04-09", isNew: false },
    ];

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background-secondary p-6">
            {/* 페이지 헤더 */}
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">대시보드</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">
                        {new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })} 기준
                    </p>
                </div>
            </div>

            {/* ── 1행: 핵심 지표 4개 ── */}
            <div className="rounded-xl border border-border bg-background">
                <div className="grid grid-cols-2 divide-x divide-border md:grid-cols-4">
                    {keyStats.map((stat) => (
                        <div key={stat.label} className="px-7 py-5">
                            <p className="text-[14px] text-foreground-secondary">{stat.label}</p>
                            <div className="mt-1.5 flex items-baseline gap-2">
                                <span className="text-2xl font-semibold text-heading tabular-nums">{stat.value}</span>
                                {stat.change && <span className="text-[14px] text-muted tabular-nums">{stat.change}</span>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── 2행: 매출/수익 + 매체별 비용 ── */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-5">
                {/* 매출/수익 요약 — 2/5 */}
                <div className="lg:col-span-2 rounded-xl border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">매출 · 수익</h2>
                        <div className="flex rounded-lg border border-border bg-background-secondary p-0.5">
                            {(["today", "week", "month"] as const).map((p) => (
                                <button key={p} onClick={() => setRevenuePeriod(p)}
                                    className={`rounded-md px-3 py-1 text-[14px] font-medium transition-colors ${revenuePeriod === p ? "bg-background text-heading shadow-xs" : "text-muted hover:text-foreground"}`}>
                                    {periodLabels[p]}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="p-6">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-[14px] text-foreground-secondary">매출</span>
                                <span className="text-[18px] font-semibold text-heading tabular-nums">{currentRevenue.sales}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-[14px] text-foreground-secondary">매체 비용</span>
                                <span className="text-[18px] font-semibold text-error tabular-nums">-{currentRevenue.cost}</span>
                            </div>
                            <div className="border-t border-border pt-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[14px] font-medium text-heading">순수익</span>
                                    <span className="text-[22px] font-bold text-primary tabular-nums">{currentRevenue.profit}</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div className="rounded-lg bg-background-secondary px-4 py-3">
                                <p className="text-[14px] text-muted">주문수</p>
                                <p className="mt-0.5 text-[16px] font-semibold text-heading tabular-nums">{currentRevenue.orders}건</p>
                            </div>
                            <div className="rounded-lg bg-background-secondary px-4 py-3">
                                <p className="text-[14px] text-muted">참여수</p>
                                <p className="mt-0.5 text-[16px] font-semibold text-heading tabular-nums">{currentRevenue.participants}건</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 매체별 비용/수익 — 3/5 */}
                <div className="lg:col-span-3 rounded-xl border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">매체별 비용 · 수익</h2>
                        <span className="text-[14px] text-muted">{periodLabels[revenuePeriod]}</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-[14px]">
                            <thead>
                                <tr className="border-b border-border bg-background-secondary">
                                    <th className="px-6 py-3 text-left font-medium text-foreground-secondary">매체</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">주문</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">매출</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">비용</th>
                                    <th className="px-4 py-3 text-right font-medium text-foreground-secondary">수익</th>
                                    <th className="px-6 py-3 text-right font-medium text-foreground-secondary">마진</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-light">
                                {mediaCosts.map((m) => (
                                    <tr key={m.name} className="hover:bg-background-secondary transition-colors">
                                        <td className="px-6 py-3 font-medium text-heading">{m.name}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{m.orders}건</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{m.sales}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-error">{m.cost}</td>
                                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{m.profit}</td>
                                        <td className="px-6 py-3 text-right tabular-nums text-muted">{m.margin}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ── 3행: 대기 중 요청 카드 ── */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {pendingItems.map((item) => (
                    <a key={item.label} href={item.href}
                        className="group flex items-center gap-4 rounded-xl border border-border bg-background px-5 py-4 transition-all hover:shadow-sm hover:border-border/60">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: `color-mix(in srgb, ${item.color} 12%, transparent)` }}>
                            <span className="text-[18px] font-bold tabular-nums" style={{ color: item.color }}>{item.count}</span>
                        </div>
                        <div>
                            <p className="text-[14px] font-medium text-heading">{item.label}</p>
                            <p className="text-[14px] text-muted">대기 중</p>
                        </div>
                        <svg className="ml-auto text-muted opacity-0 transition-opacity group-hover:opacity-100" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 12L10 8L6 4" /></svg>
                    </a>
                ))}
            </div>

            {/* ── 4행: 캠페인 현황 + 시간대별 참여수 ── */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-5">
                {/* 캠페인 현황 — 2/5 */}
                <div className="lg:col-span-2 rounded-xl border border-border bg-background">
                    <div className="border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">캠페인 현황</h2>
                        <p className="mt-0.5 text-[14px] text-muted">미션 유형별 진행 중인 캠페인</p>
                    </div>
                    <div className="divide-y divide-border-light">
                        {campaigns.map((c) => (
                            <div key={c.type} className="flex items-center justify-between px-6 py-3.5">
                                <div className="flex items-center gap-3">
                                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                                    <span className="text-[14px] text-foreground">{c.type}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[14px] font-semibold text-heading tabular-nums">{c.active}</span>
                                    <span className="text-[14px] text-muted tabular-nums">/ {c.total}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 시간대별 참여수 — 3/5 */}
                <div className="lg:col-span-3 rounded-xl border border-border bg-background">
                    <div className="border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">시간대별 참여수</h2>
                        <p className="mt-0.5 text-[14px] text-muted">오늘 리워드 참여 현황 (시간별)</p>
                    </div>
                    <div className="px-6 py-5">
                        <div className="flex items-end gap-[3px]" style={{ height: 120 }}>
                            {hourlyData.map((h) => {
                                const height = h.count > 0 ? Math.max((h.count / maxCount) * 100, 4) : 4;
                                const isNow = h.hour === new Date().getHours();
                                const barClass = isNow ? "bg-primary" : h.count > 0 ? "bg-primary/40" : "bg-background-tertiary";
                                return (
                                    <div key={h.hour} className="group relative flex-1">
                                        <div className={`w-full rounded-sm transition-colors ${barClass}`}
                                            style={{ height: `${height}%` }} />
                                        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-heading px-2 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap">
                                            {h.hour}시: {h.count}건
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-2 flex justify-between text-[14px] text-muted tabular-nums">
                            <span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>23시</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── 5행: 신규 가입 + 최근 활동 + 공지 ── */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* 신규 가입 */}
                <div className="rounded-xl border border-border bg-background">
                    <div className="border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">신규 가입</h2>
                        <p className="mt-0.5 text-[14px] text-muted">최근 7일 회원가입 현황</p>
                    </div>
                    <div className="px-6 py-5">
                        <div className="flex items-end gap-2" style={{ height: 80 }}>
                            {signupDays.map((s) => {
                                const height = s.count > 0 ? Math.max((s.count / maxSignup) * 100, 6) : 6;
                                const barClass = s.count > 0 ? "bg-primary" : "bg-background-tertiary";
                                return (
                                    <div key={s.date} className="flex flex-1 flex-col items-center gap-1">
                                        <span className="text-[10px] font-medium text-heading tabular-nums">{s.count}</span>
                                        <div className={`w-full rounded-sm ${barClass}`} style={{ height: `${height}%` }} />
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-2 flex justify-between text-[14px] text-muted">
                            {signupDays.map((s) => (
                                <span key={s.date} className="flex-1 text-center">{s.date}</span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* 최근 활동 */}
                <div className="rounded-xl border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">최근 활동</h2>
                        <span className="text-[14px] text-muted">오늘</span>
                    </div>
                    {recentActivities.length > 0 ? (
                        <div className="divide-y divide-border-light">
                            {recentActivities.map((a, i) => (
                                <div key={i} className="flex items-start justify-between px-6 py-3">
                                    <p className="text-[14px] text-foreground">{a.text}</p>
                                    <span className="flex-shrink-0 text-[14px] text-muted">{a.time}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center">
                                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-background-secondary">
                                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted" strokeLinecap="round"><rect x="3" y="4" width="12" height="11" rx="2" /><path d="M3 8H15" /></svg>
                                </div>
                                <p className="text-[14px] text-muted">활동 데이터 없음</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* 공지사항 */}
                <div className="rounded-xl border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">공지사항</h2>
                        <button className="text-[14px] text-primary hover:text-primary-hover">더보기 &gt;</button>
                    </div>
                    <div className="divide-y divide-border-light">
                        {notices.map((notice) => (
                            <div key={notice.title} className="px-6 py-3.5 transition-colors hover:bg-background-secondary cursor-pointer">
                                <div className="flex items-center gap-2">
                                    <p className="text-[14px] text-foreground truncate">{notice.title}</p>
                                    {notice.isNew && (
                                        <span className="flex-shrink-0 rounded bg-error px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground leading-none">N</span>
                                    )}
                                </div>
                                <p className="mt-1 text-[14px] text-muted tabular-nums">{notice.date}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
