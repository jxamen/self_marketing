"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const returnTo = searchParams.get("returnTo");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });

            const json = await res.json() as { data?: { accessToken: string; refreshToken: string; user: { role: string; permissionsJson: string | null } }; error?: { message: string } };

            if (!res.ok) {
                setError(json.error?.message ?? "로그인에 실패했습니다");
                return;
            }

            const role = json.data!.user.role;
            const hqRoles = ["hq_admin", "hq_ops", "finance_ops", "rv_ops"];
            if (!hqRoles.includes(role)) {
                setError("관리자 계정이 아닙니다. 해당 포탈에서 로그인해주세요.");
                return;
            }

            localStorage.setItem("accessToken", json.data!.accessToken);
            localStorage.setItem("refreshToken", json.data!.refreshToken);
            localStorage.setItem("userRole", role);
            localStorage.setItem("permissionsJson", json.data!.user.permissionsJson ?? "");

            // returnTo 안전성 체크 (외부 URL 차단) 후 이동
            const safeReturn = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;
            router.push(safeReturn ?? "/dashboard");
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            {/* 로고 */}
            <div className="mb-10">
                <div className="flex items-center gap-2 mb-8">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-primary">
                        <rect width="28" height="28" rx="8" fill="currentColor" />
                        <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="14" cy="14" r="2" fill="white" />
                    </svg>
                    <span className="text-[17px] font-bold text-heading">셀프마케팅</span>
                </div>
                <h1 className="text-[28px] font-bold text-heading">로그인</h1>
            </div>

            {/* 폼 */}
            <form onSubmit={handleSubmit}>
                {/* 이메일 */}
                <div className="mb-6">
                    <label htmlFor="email" className="mb-2 block text-[14px] font-medium text-heading">
                        이메일 주소
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                    />
                </div>

                {/* 비밀번호 */}
                <div className="mb-8">
                    <label htmlFor="password" className="mb-2 block text-[14px] font-medium text-heading">
                        비밀번호
                    </label>
                    <input
                        id="password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                    />
                </div>

                {/* 에러 메시지 */}
                {error && (
                    <div className="mb-6 rounded-lg bg-error-light px-4 py-3 text-[14px] text-error">
                        {error}
                    </div>
                )}

                {/* 하단 — 링크 + 버튼 */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[14px]">
                        <Link href="/signup" className="text-foreground-secondary hover:text-primary transition-colors">
                            회원가입
                        </Link>
                        <span className="text-border">|</span>
                        <Link href="/forgot-password" className="text-foreground-secondary hover:text-primary transition-colors">
                            비밀번호 찾기
                        </Link>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                    >
                        {loading ? "로그인 중..." : "로그인"}
                    </button>
                </div>
            </form>
        </div>
    );
}
