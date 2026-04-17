"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";

export function LoginMinimal({ email, password, error, loading, brandName, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <div className="w-full max-w-xs">
                <h1 className="text-center text-[32px] font-bold tracking-tight text-heading">{brandName}</h1>

                <form onSubmit={onSubmit} className="mt-12 space-y-4">
                    <input type="email" required placeholder="이메일" value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                        className="w-full border-0 border-b border-border bg-transparent px-0 py-3 text-[15px] text-heading outline-none focus:border-primary" />
                    <input type="password" required placeholder="비밀번호" value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                        className="w-full border-0 border-b border-border bg-transparent px-0 py-3 text-[15px] text-heading outline-none focus:border-primary" />

                    {error && <p className="text-center text-[13px] text-error">{error}</p>}

                    <button type="submit" disabled={loading}
                        className="w-full rounded-full bg-primary py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {loading ? "로그인 중..." : "로그인"}
                    </button>
                </form>

                <p className="mt-8 text-center text-[13px] text-foreground-secondary">
                    <Link href="/signup" className="hover:text-primary">계정 만들기</Link>
                </p>
            </div>
        </div>
    );
}
