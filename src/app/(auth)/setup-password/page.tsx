"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function SetupPasswordPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><p className="text-[14px] text-muted">로딩 중...</p></div>}>
            <SetupPasswordContent />
        </Suspense>
    );
}

function SetupPasswordContent() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [success, setSuccess] = useState(false);

    if (!token) {
        return (
            <div className="py-16 text-center">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-error/10">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-error">
                        <circle cx="18" cy="18" r="14" />
                        <path d="M18 12V20" />
                        <circle cx="18" cy="25" r="1" fill="currentColor" />
                    </svg>
                </div>
                <h1 className="text-[24px] font-bold text-heading">잘못된 접근입니다</h1>
                <p className="mt-4 text-[14px] text-foreground-secondary">초대 링크가 올바르지 않습니다.</p>
                <Link href="/login" className="mt-8 inline-block rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover">
                    로그인으로 이동
                </Link>
            </div>
        );
    }

    if (success) {
        return (
            <div className="py-16 text-center">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-success">
                        <circle cx="18" cy="18" r="14" />
                        <path d="M12 18L16 22L24 14" />
                    </svg>
                </div>
                <h1 className="text-[24px] font-bold text-heading leading-relaxed">
                    비밀번호 설정이<br />완료되었습니다
                </h1>
                <p className="mt-4 text-[14px] text-foreground-secondary">이제 로그인할 수 있습니다.</p>
                <Link href="/login" className="mt-8 inline-block rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover">
                    로그인하기
                </Link>
            </div>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");

        if (password.length < 8) {
            setErrorMsg("비밀번호는 8자 이상이어야 합니다");
            return;
        }

        if (password !== confirmPassword) {
            setErrorMsg("비밀번호가 일치하지 않습니다");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/setup-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password }),
            });

            const json = await res.json() as { error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "비밀번호 설정에 실패했습니다");
                return;
            }

            setSuccess(true);
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="py-16">
            <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-background-secondary">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent-purple">
                    <rect x="9" y="18" width="22" height="16" rx="3" />
                    <path d="M13 18V13C13 9.13 16.13 6 20 6C23.87 6 27 9.13 27 13V18" />
                    <circle cx="20" cy="26" r="2" fill="currentColor" />
                    <path d="M20 28V30" />
                </svg>
            </div>

            <h1 className="text-[28px] font-bold text-heading leading-snug">
                비밀번호를<br />설정해주세요
            </h1>
            <p className="mt-4 text-[14px] text-foreground-secondary">
                셀프마케팅 계정의 비밀번호를 설정합니다.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                        placeholder="비밀번호 (8자 이상)" autoComplete="new-password" minLength={8}
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary" />
                </div>
                <div>
                    <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="비밀번호 확인" autoComplete="new-password" minLength={8}
                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary" />
                </div>

                {errorMsg && (
                    <div className="rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>
                )}

                <button type="submit" disabled={loading || !password || !confirmPassword}
                    className="mt-4 w-full rounded-lg bg-primary py-3 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-40">
                    {loading ? "설정 중..." : "비밀번호 설정"}
                </button>
            </form>
        </div>
    );
}
