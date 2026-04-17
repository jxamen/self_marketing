"use client";

import { useEffect, useState } from "react";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { apiFetch } from "@/lib/utils/api-client";

type Style = "header" | "header-light" | "lnb" | "footer";

/** 포인트(잔액) 위젯 — header / lnb / footer 위치별 스타일 자동 */
export function PointsWidget({ style = "header" }: { style?: Style }) {
    const [balance, setBalance] = useState<number | null>(null);
    useEffect(() => {
        apiFetch("/api/v1/client/balance")
            .then((r) => r.json() as Promise<{ data?: { available: number } }>)
            .then((json) => { if (json.data) setBalance(json.data.available); })
            .catch(() => {});
    }, []);
    const text = balance !== null ? `${balance.toLocaleString()}P` : "-";

    if (style === "header-light") {
        return (
            <Link href="/wallet" className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[14px] font-medium text-primary-foreground backdrop-blur hover:bg-white/30">
                <span className="tabular-nums">{text}</span>
            </Link>
        );
    }
    if (style === "lnb") {
        return (
            <Link href="/wallet" className="flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2 text-[13px] hover:bg-primary/15">
                <span className="font-medium text-foreground-secondary">포인트</span>
                <span className="tabular-nums font-semibold text-primary">{text}</span>
            </Link>
        );
    }
    if (style === "footer") {
        return (
            <Link href="/wallet" className="text-[12px] text-foreground-secondary hover:text-primary">
                포인트: <span className="tabular-nums font-medium text-foreground">{text}</span>
            </Link>
        );
    }
    // header (default)
    return (
        <Link href="/wallet" className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-[14px] font-medium text-primary hover:bg-primary/15">
            <span className="tabular-nums">{text}</span>
        </Link>
    );
}

/** 로그아웃 아이콘 — 컴포넌트 바깥으로 분리 (render 중 재선언 방지) */
function LogoutIcon({ size = 16 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
            <path d="M7 17H4C3.45 17 3 16.55 3 16V4C3 3.45 3.45 3 4 3H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M14 14L18 10L14 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18 10H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

/** 로그아웃 위젯 (이전 UserWidget) — 클릭 시 토큰 제거 후 /login 이동 */
export function UserWidget({ style = "header" }: { style?: Style }) {
    const handleLogout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("userRole");
        localStorage.removeItem("permissionsJson");
        const isRewritten = typeof window !== "undefined" && !window.location.pathname.startsWith("/client/");
        window.location.href = isRewritten ? "/login" : "/client/login";
    };

    if (style === "header-light") {
        return (
            <button onClick={handleLogout} title="로그아웃" className="flex h-8 items-center gap-1.5 rounded-full bg-white/20 px-3 text-[13px] font-medium text-primary-foreground backdrop-blur hover:bg-white/30">
                <LogoutIcon />
                <span>로그아웃</span>
            </button>
        );
    }
    if (style === "lnb") {
        return (
            <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-foreground-secondary hover:bg-background-secondary hover:text-foreground">
                <LogoutIcon size={18} />
                <span className="font-medium">로그아웃</span>
            </button>
        );
    }
    if (style === "footer") {
        return (
            <button onClick={handleLogout} className="flex items-center gap-1 text-[12px] text-foreground-secondary hover:text-primary">
                <LogoutIcon size={14} />
                로그아웃
            </button>
        );
    }
    // header (default)
    return (
        <button onClick={handleLogout} title="로그아웃" className="flex h-8 items-center gap-1.5 rounded-lg bg-primary/10 px-3 text-[13px] font-medium text-primary hover:bg-primary/15">
            <LogoutIcon />
            <span>로그아웃</span>
        </button>
    );
}
