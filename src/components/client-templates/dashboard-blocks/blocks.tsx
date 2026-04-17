"use client";

import { useEffect, useState } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { apiFetch } from "@/lib/utils/api-client";
import {
    type Balance, type Order,
    STATUS_LABELS, STATUS_STYLES, formatDate, formatAmt,
} from "./shared";

/* ─── 타이틀 ─── */
export function TitleBlock({ text, variant, color }: { text: string; variant: string; color?: string }) {
    const style = color ? { color } : undefined;
    if (variant === "centered") {
        return <h1 className={`text-center text-3xl font-bold ${color ? "" : "text-heading"}`} style={style}>{text}</h1>;
    }
    if (variant === "label") {
        return <p className={`text-[12px] font-semibold uppercase tracking-wider ${color ? "" : "text-muted"}`} style={style}>{text}</p>;
    }
    return <h1 className={`text-2xl ${color ? "" : "text-heading"}`} style={style}>{text}</h1>;
}

export function SubtitleBlock({ text, variant, color }: { text: string; variant: string; color?: string }) {
    const style = color ? { color } : undefined;
    if (variant === "muted") {
        return <p className={`text-[13px] ${color ? "" : "text-muted"}`} style={style}>{text}</p>;
    }
    if (variant === "pill") {
        return (
            <span
                className={`inline-flex rounded-full border bg-background-secondary px-3 py-1 text-[12px] font-medium ${color ? "border-current" : "border-border text-foreground-secondary"}`}
                style={style}
            >
                {text}
            </span>
        );
    }
    return <p className={`text-[14px] ${color ? "" : "text-foreground-secondary"}`} style={style}>{text}</p>;
}

/* ─── 히어로 배너 ─── */
export function BannerBlock({
    brand, title, subtitle, ctaLabel, variant, color,
}: {
    brand: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    variant: string;
    color?: string;
}) {
    const distributor = useDistributor();
    const brandText = brand && brand.trim() ? brand : distributor.name;

    // 사용자가 컬러를 지정한 경우 → 모든 variant에 우선 적용 (그라디언트는 color → darker color)
    const useCustom = !!color;
    const bgClass = useCustom ? "" :
        variant === "solid" ? "bg-primary" :
        variant === "dark" ? "bg-slate-900" :
        "bg-gradient-to-br from-primary to-primary-hover"; // gradient (default)
    const textColor = !useCustom && variant === "dark" ? "text-slate-100" : "text-primary-foreground";
    const customBg = useCustom
        ? variant === "solid" ? color
            : variant === "dark" ? color
                : `linear-gradient(135deg, ${color}, ${shade(color!, -20)})`
        : undefined;
    const btnClass = !useCustom && variant === "dark"
        ? "bg-primary text-primary-foreground hover:bg-primary-hover"
        : "bg-white text-primary hover:bg-white/90";

    return (
        <div
            className={`relative overflow-hidden rounded-2xl p-5 shadow-lg sm:p-8 ${bgClass} ${textColor}`}
            style={useCustom ? { background: customBg, color: "#ffffff" } : undefined}
        >
            <div className="relative z-10">
                <p className="text-[13px] font-medium opacity-90 sm:text-[14px]">{brandText}</p>
                <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-3xl">{title}</h2>
                {subtitle && <p className="mt-2 text-[13px] opacity-90 sm:text-[15px]">{subtitle}</p>}
                {ctaLabel && (
                    <Link href="/products"
                        className={`mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold shadow-md sm:mt-6 sm:px-5 sm:py-2.5 sm:text-[14px] ${btnClass}`}
                        style={useCustom ? { backgroundColor: "#ffffff", color: color } : undefined}>
                        {ctaLabel} →
                    </Link>
                )}
            </div>
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 sm:h-48 sm:w-48" />
            <div className="absolute -bottom-12 right-20 h-24 w-24 rounded-full bg-white/5 sm:h-32 sm:w-32" />
        </div>
    );
}

/** hex 색상을 percent 만큼 밝게/어둡게 (음수=어둡게) */
function shade(hex: string, pct: number): string {
    const m = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const num = parseInt(m[1], 16);
    let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
    const f = pct / 100;
    r = Math.max(0, Math.min(255, Math.round(r + (f >= 0 ? (255 - r) * f : r * f))));
    g = Math.max(0, Math.min(255, Math.round(g + (f >= 0 ? (255 - g) * f : g * f))));
    b = Math.max(0, Math.min(255, Math.round(b + (f >= 0 ? (255 - b) * f : b * f))));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/* ─── 잔액 통계 ─── */
export function BalanceStatsBlock({ balance, variant }: { balance: Balance | null; variant: string }) {
    if (variant === "big-hero") {
        return (
            <div className="rounded-xl border border-border bg-background p-4 sm:p-6">
                <p className="text-[13px] text-muted">보유 포인트</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-heading sm:text-4xl">
                    {balance ? `${balance.available.toLocaleString()}P` : "-"}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-[12px] sm:mt-4 sm:gap-4 sm:pt-4 sm:text-[13px]">
                    <div>
                        <p className="text-muted">총 충전</p>
                        <p className="mt-0.5 tabular-nums font-semibold text-success">
                            {balance ? `+${balance.totalCharged.toLocaleString()}` : "-"}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted">총 사용</p>
                        <p className="mt-0.5 tabular-nums font-semibold text-error">
                            {balance ? `-${balance.totalUsed.toLocaleString()}` : "-"}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted">사용률</p>
                        <p className="mt-0.5 tabular-nums font-semibold text-primary">
                            {balance && balance.totalCharged > 0 ? `${Math.round((balance.totalUsed / balance.totalCharged) * 100)}%` : "-"}
                        </p>
                    </div>
                </div>
            </div>
        );
    }
    if (variant === "compact-row") {
        return (
            <div className="flex flex-wrap items-center gap-6 rounded-lg border border-border bg-background px-5 py-4">
                <div>
                    <p className="text-[12px] text-muted">보유</p>
                    <p className="mt-0.5 text-xl tabular-nums font-semibold text-heading">
                        {balance ? `${balance.available.toLocaleString()}P` : "-"}
                    </p>
                </div>
                <div className="h-10 w-px bg-border" />
                <div>
                    <p className="text-[12px] text-muted">총 충전</p>
                    <p className="mt-0.5 text-[14px] tabular-nums text-success">
                        {balance ? `+${balance.totalCharged.toLocaleString()}` : "-"}
                    </p>
                </div>
                <div>
                    <p className="text-[12px] text-muted">총 사용</p>
                    <p className="mt-0.5 text-[14px] tabular-nums text-error">
                        {balance ? `-${balance.totalUsed.toLocaleString()}` : "-"}
                    </p>
                </div>
                <Link href="/products"
                    className="ml-auto rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 새 주문
                </Link>
            </div>
        );
    }
    // cards-4 (default)
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <p className="text-[14px] text-foreground-secondary">보유 포인트</p>
                <p className="mt-1 text-2xl tabular-nums font-semibold text-heading">{balance ? `${balance.available.toLocaleString()}P` : "-"}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-5">
                <p className="text-[14px] text-foreground-secondary">총 충전</p>
                <p className="mt-1 text-xl tabular-nums font-semibold text-success">{balance ? `+${balance.totalCharged.toLocaleString()}` : "-"}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-5">
                <p className="text-[14px] text-foreground-secondary">총 사용</p>
                <p className="mt-1 text-xl tabular-nums font-semibold text-error">{balance ? `-${balance.totalUsed.toLocaleString()}` : "-"}</p>
            </div>
            <Link href="/products" className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-5 transition-colors hover:border-primary/40">
                <p className="text-[15px] font-semibold text-primary">새 주문 생성</p>
                <p className="mt-1 text-[13px] text-foreground-secondary">상품 보기 →</p>
            </Link>
        </div>
    );
}

/* ─── 빠른 링크 ─── */
const QUICK_LINKS = [
    { href: "/wallet",   label: "충전 요청" },
    { href: "/orders",   label: "전체 주문" },
    { href: "/products", label: "상품 목록" },
    { href: "/charge",   label: "충전 관리" },
];

export function QuickLinksBlock({ variant }: { variant: string }) {
    if (variant === "cards") {
        return (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {QUICK_LINKS.map((l) => (
                    <Link key={l.href} href={l.href}
                        className="rounded-xl border border-border bg-background p-4 text-center transition-colors hover:border-primary/40">
                        <p className="text-[14px] font-medium text-heading">{l.label}</p>
                        <p className="mt-1 text-[12px] text-primary">이동 →</p>
                    </Link>
                ))}
            </div>
        );
    }
    if (variant === "pills") {
        return (
            <div className="flex flex-wrap gap-2">
                {QUICK_LINKS.map((l) => (
                    <Link key={l.href} href={l.href}
                        className="rounded-full bg-primary/10 px-4 py-1.5 text-[13px] font-medium text-primary hover:bg-primary/15">
                        {l.label}
                    </Link>
                ))}
            </div>
        );
    }
    // buttons (default)
    return (
        <div className="flex flex-wrap items-center gap-3">
            {QUICK_LINKS.map((l) => (
                <Link key={l.href} href={l.href}
                    className="rounded-lg border border-border bg-background px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                    {l.label}
                </Link>
            ))}
        </div>
    );
}

/* ─── 최근 주문 ─── */
export function RecentOrdersBlock({ orders, loading, variant }: { orders: Order[]; loading: boolean; variant: string }) {
    const Header = (
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-[15px] font-semibold text-heading">최근 주문</h2>
            <Link href="/orders" className="text-[13px] text-primary hover:underline">전체 보기</Link>
        </div>
    );

    if (variant === "list") {
        return (
            <div className="rounded-xl border border-border bg-background">
                {Header}
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-10 text-center text-[14px] text-muted">로딩 중...</li>
                    ) : orders.length === 0 ? (
                        <li className="px-5 py-10 text-center text-[14px] text-muted">주문 내역이 없습니다</li>
                    ) : orders.map((o) => (
                        <li key={o.id}>
                            <Link href={`/orders/${o.id}`}
                                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-background-secondary">
                                <div className="flex-1">
                                    <p className="font-medium text-heading">{o.productTitle ?? `주문 #${o.id}`}</p>
                                    <p className="mt-0.5 text-[12px] text-muted">{formatDate(o.createdAt)}</p>
                                </div>
                                <span className="tabular-nums font-semibold text-heading">{formatAmt(o.totalPrice)}</span>
                                <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                    {STATUS_LABELS[o.status] ?? o.status}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    if (variant === "compact") {
        return (
            <div className="rounded-xl border border-border bg-background">
                {Header}
                <ul className="divide-y divide-border-light">
                    {loading ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">로딩 중...</li>
                    ) : orders.length === 0 ? (
                        <li className="px-5 py-8 text-center text-[13px] text-muted">주문 내역이 없습니다</li>
                    ) : orders.map((o) => (
                        <li key={o.id}>
                            <Link href={`/orders/${o.id}`}
                                className="flex items-center gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-background-secondary">
                                <span className="w-12 tabular-nums text-muted">#{o.id}</span>
                                <span className="flex-1 truncate font-medium text-foreground">{o.productTitle ?? `주문 #${o.id}`}</span>
                                <span className="tabular-nums text-foreground">{formatAmt(o.totalPrice)}</span>
                                <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                    {STATUS_LABELS[o.status] ?? o.status}
                                </span>
                                <span className="w-20 text-right tabular-nums text-[12px] text-muted">{formatDate(o.createdAt)}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    // table (default)
    return (
        <div className="rounded-xl border border-border bg-background">
            {Header}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">상품</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">금액</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                            <th className="px-5 py-3 text-center font-medium text-foreground-secondary">주문일</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {loading ? (
                            <tr><td colSpan={4} className="px-5 py-10 text-center text-muted">로딩 중...</td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan={4} className="px-5 py-10 text-center text-muted">주문 내역이 없습니다</td></tr>
                        ) : orders.map((o) => (
                            <tr key={o.id} className="transition-colors hover:bg-background-secondary">
                                <td className="px-5 py-3">
                                    <Link href={`/orders/${o.id}`} className="font-medium text-heading hover:text-primary">
                                        {o.productTitle ?? `주문 #${o.id}`}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums font-medium text-heading">{formatAmt(o.totalPrice)}</td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${STATUS_STYLES[o.status] ?? ""}`}>
                                        {STATUS_LABELS[o.status] ?? o.status}
                                    </span>
                                </td>
                                <td className="px-5 py-3 text-center tabular-nums text-foreground">{formatDate(o.createdAt)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/* ─── 충전 요약 ─── */
export function ChargeSummaryBlock({ balance, variant, color }: { balance: Balance | null; variant: string; color?: string }) {
    if (variant === "hero") {
        const bg = color
            ? `linear-gradient(135deg, ${color}cc, ${color})`
            : undefined;
        return (
            <div
                className={`rounded-2xl p-4 text-white shadow-md sm:p-6 ${color ? "" : "bg-gradient-to-br from-success/80 to-success"}`}
                style={bg ? { background: bg } : undefined}
            >
                <div className="flex items-center justify-between">
                    <p className="text-[14px] font-medium opacity-90">충전 현황</p>
                    <Link href="/charge" className="text-[12px] opacity-90 hover:underline">전체 →</Link>
                </div>
                <p className="mt-3 text-xl font-bold tabular-nums sm:text-2xl">
                    {balance ? formatAmt(balance.totalCharged) : "-"}
                </p>
                <Link href="/wallet"
                    className={`mt-4 inline-block rounded-lg bg-white px-4 py-2 text-[13px] font-semibold hover:bg-white/90 ${color ? "" : "text-success"}`}
                    style={color ? { color } : undefined}>
                    충전하기
                </Link>
            </div>
        );
    }
    if (variant === "minimal") {
        return (
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-5 py-4">
                <div>
                    <p className="text-[12px] text-muted">총 충전액</p>
                    <p
                        className={`mt-0.5 text-[18px] tabular-nums font-semibold ${color ? "" : "text-success"}`}
                        style={color ? { color } : undefined}
                    >
                        {balance ? formatAmt(balance.totalCharged) : "-"}
                    </p>
                </div>
                <Link href="/wallet"
                    className={`rounded-lg px-4 py-2 text-[13px] font-semibold text-primary-foreground hover:opacity-90 ${color ? "" : "bg-primary hover:bg-primary-hover"}`}
                    style={color ? { backgroundColor: color, color: "#ffffff" } : undefined}>
                    충전
                </Link>
            </div>
        );
    }
    // default
    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-heading">충전 현황</h2>
                <Link href="/charge" className="text-[13px] text-primary hover:underline">전체 →</Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[14px]">
                <div>
                    <p className="text-[12px] text-muted">총 충전액</p>
                    <p
                        className={`mt-0.5 tabular-nums font-semibold ${color ? "" : "text-success"}`}
                        style={color ? { color } : undefined}
                    >{balance ? formatAmt(balance.totalCharged) : "-"}</p>
                </div>
                <div>
                    <p className="text-[12px] text-muted">총 사용액</p>
                    <p className="mt-0.5 tabular-nums font-semibold text-error">{balance ? formatAmt(balance.totalUsed) : "-"}</p>
                </div>
            </div>
            <Link href="/wallet"
                className={`mt-3 block w-full rounded-lg py-2.5 text-center text-[13px] font-semibold text-primary-foreground hover:opacity-90 ${color ? "" : "bg-primary hover:bg-primary-hover"}`}
                style={color ? { backgroundColor: color, color: "#ffffff" } : undefined}>
                충전하기
            </Link>
        </div>
    );
}

/* ─── 포인트 내역 요약 ─── */
export function PointActivityBlock({ balance, variant, color }: { balance: Balance | null; variant: string; color?: string }) {
    if (variant === "big-number") {
        return (
            <div className="rounded-xl border border-border bg-background p-4 text-center sm:p-6">
                <p className="text-[12px] uppercase tracking-wider text-muted">사용 가능 포인트</p>
                <p
                    className={`mt-2 text-3xl font-bold tabular-nums sm:text-5xl ${color ? "" : "text-heading"}`}
                    style={color ? { color } : undefined}
                >
                    {balance ? balance.available.toLocaleString() : "-"}
                </p>
                <p className="mt-1 text-[14px] text-foreground-secondary">P</p>
                <Link href="/wallet"
                    className={`mt-4 inline-block text-[13px] hover:underline ${color ? "" : "text-primary"}`}
                    style={color ? { color } : undefined}>
                    내역 보기 →
                </Link>
            </div>
        );
    }
    if (variant === "card") {
        return (
            <div
                className={`rounded-2xl p-4 text-primary-foreground sm:p-6 ${color ? "" : "bg-primary"}`}
                style={color ? { backgroundColor: color, color: "#ffffff" } : undefined}
            >
                <p className="text-[13px] opacity-80">사용 가능 포인트</p>
                <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
                    {balance ? `${balance.available.toLocaleString()}P` : "-"}
                </p>
                <Link href="/wallet" className="mt-4 inline-block rounded-lg bg-white/20 px-4 py-1.5 text-[12px] font-medium backdrop-blur hover:bg-white/30">
                    내역 →
                </Link>
            </div>
        );
    }
    // default: progress bar
    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-heading">포인트</h2>
                <Link href="/wallet"
                    className={`text-[13px] hover:underline ${color ? "" : "text-primary"}`}
                    style={color ? { color } : undefined}>
                    내역 →
                </Link>
            </div>
            <p className="mt-3 text-[13px] text-muted">사용 가능 포인트</p>
            <p
                className={`mt-0.5 text-2xl tabular-nums font-bold sm:text-3xl ${color ? "" : "text-heading"}`}
                style={color ? { color } : undefined}
            >
                {balance ? `${balance.available.toLocaleString()}P` : "-"}
            </p>
            {balance && balance.totalCharged > 0 && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background-secondary">
                    <div
                        className={`h-full ${color ? "" : "bg-primary"}`}
                        style={{
                            width: `${Math.max(0, Math.min(100, 100 - (balance.totalUsed / balance.totalCharged) * 100))}%`,
                            ...(color ? { backgroundColor: color } : {}),
                        }}
                    />
                </div>
            )}
        </div>
    );
}

/* ─── 추천 상품 ─── */
type ProductItem = {
    id: number;
    title: string;
    productType: string;
    productTypeName: string | null;
    salePrice: number;
};

export function ProductsHighlightBlock({ variant }: { variant: string }) {
    const [items, setItems] = useState<ProductItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiFetch("/api/v1/client/products?perPage=3")
            .then((r) => r.json() as Promise<{ data?: ProductItem[] }>)
            .then((json) => { if (json.data) setItems(json.data); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const Header = (
        <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-heading">추천 상품</h2>
            <Link href="/products" className="text-[13px] text-primary hover:underline">전체 →</Link>
        </div>
    );

    if (loading) {
        return <div className="rounded-xl border border-border bg-background p-5">{Header}<p className="mt-3 text-center text-[13px] text-muted">로딩 중...</p></div>;
    }
    if (items.length === 0) {
        return <div className="rounded-xl border border-border bg-background p-5">{Header}<p className="mt-3 text-center text-[13px] text-muted">등록된 상품이 없습니다</p></div>;
    }

    if (variant === "list") {
        return (
            <div className="rounded-xl border border-border bg-background p-5">
                {Header}
                <ul className="mt-3 divide-y divide-border-light">
                    {items.map((p) => (
                        <li key={p.id}>
                            <Link href={`/products/${p.id}`}
                                className="flex items-center justify-between py-3 transition-colors hover:text-primary">
                                <div className="min-w-0 flex-1">
                                    <p className="text-[12px] text-muted">{p.productTypeName ?? p.productType}</p>
                                    <p className="mt-0.5 truncate text-[14px] font-semibold text-heading">{p.title}</p>
                                </div>
                                <p className="tabular-nums text-[14px] font-bold text-primary">{formatAmt(p.salePrice)}</p>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    if (variant === "compact") {
        return (
            <div className="rounded-xl border border-border bg-background p-5">
                {Header}
                <ul className="mt-3 space-y-1">
                    {items.map((p) => (
                        <li key={p.id}>
                            <Link href={`/products/${p.id}`}
                                className="flex items-center gap-3 rounded-md px-2 py-1.5 text-[13px] transition-colors hover:bg-background-secondary">
                                <span className="truncate font-medium text-heading">{p.title}</span>
                                <span className="ml-auto rounded bg-primary/10 px-2 py-0.5 text-[11px] text-primary">{p.productTypeName ?? p.productType}</span>
                                <span className="w-20 text-right tabular-nums text-foreground">{formatAmt(p.salePrice)}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    // cards (default)
    return (
        <div className="rounded-xl border border-border bg-background p-5">
            {Header}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {items.map((p) => (
                    <Link key={p.id} href={`/products/${p.id}`}
                        className="rounded-lg border border-border-light bg-background-secondary p-4 transition-colors hover:border-primary/40 hover:bg-background">
                        <p className="text-[12px] text-muted">{p.productTypeName ?? p.productType}</p>
                        <p className="mt-1 truncate text-[14px] font-semibold text-heading">{p.title}</p>
                        <p className="mt-2 tabular-nums text-[14px] font-bold text-primary">{formatAmt(p.salePrice)}</p>
                        <p className="mt-1 text-[12px] text-primary">보러가기 →</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}
