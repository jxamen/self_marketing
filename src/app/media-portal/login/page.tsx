"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function MediaPortalLoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const returnTo = searchParams.get("returnTo");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e?: React.SyntheticEvent) {
        e?.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });

            const json = await res.json() as {
                data?: { accessToken: string; refreshToken: string; user: { role: string; permissionsJson: string | null } };
                error?: { message: string };
            };

            if (!res.ok) {
                setError(json.error?.message ?? "로그인에 실패했습니다");
                return;
            }

            const role = json.data!.user.role;
            if (role !== "media_user") {
                setError("매체 담당자 계정이 아닙니다.");
                return;
            }

            localStorage.setItem("accessToken", json.data!.accessToken);
            localStorage.setItem("refreshToken", json.data!.refreshToken);
            localStorage.setItem("userRole", role);
            localStorage.setItem("permissionsJson", json.data!.user.permissionsJson ?? "");

            const safeReturn = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;
            router.push(safeReturn ?? "/media-portal/report");
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <div className="flex flex-1 items-center justify-center px-4">
                <div className="w-full max-w-md">
                    <div className="mb-10">
                        <div className="mb-8 flex items-center gap-2">
                            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                <rect width="28" height="28" rx="8" fill="var(--color-primary)" />
                                <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                                <circle cx="14" cy="14" r="2" fill="white" />
                            </svg>
                            <span className="text-[17px] font-bold text-heading">매체 포탈</span>
                        </div>
                        <h1 className="text-[28px] font-bold text-heading">로그인</h1>
                        <p className="mt-2 text-[14px] text-foreground-secondary">매체 담당자 계정으로 로그인합니다</p>
                    </div>

                    <div>
                        <div className="mb-6">
                            <label htmlFor="email" className="mb-2 block text-[14px] font-medium text-heading">이메일 주소</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e)}
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                            />
                        </div>
                        <div className="mb-8">
                            <label htmlFor="password" className="mb-2 block text-[14px] font-medium text-heading">비밀번호</label>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e)}
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                            />
                        </div>

                        {error && (
                            <div className="mb-6 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={loading}
                            className="w-full rounded-lg bg-primary py-3 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                        >
                            {loading ? "로그인 중..." : "로그인"}
                        </button>
                    </div>
                </div>
            </div>
            <footer className="border-t border-border px-8 py-6 text-[12px] text-muted">
                <div className="mx-auto max-w-md">
                    <p>Copyright &copy; 2026. All Rights Reserved.</p>
                </div>
            </footer>
        </div>
    );
}
