"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";

export function LoginSplit({ email, password, error, loading, brandName, logoUrl, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    return (
        <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
            {/* 좌측 브랜드 배너 */}
            <div className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-primary to-primary-hover p-12 text-primary-foreground lg:flex">
                <div className="relative z-10 max-w-md">
                    <div className="mb-6 flex items-center gap-3">
                        {logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={logoUrl} alt="" className="h-10 w-10 object-contain" />
                        ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 7L10 3L16 7V13L10 17L4 13V7Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                            </div>
                        )}
                        <span className="text-[20px] font-bold">{brandName}</span>
                    </div>
                    <h2 className="text-[36px] font-bold leading-tight tracking-tight">
                        리워드 마케팅을<br />
                        쉽고 빠르게
                    </h2>
                    <p className="mt-4 text-[16px] opacity-90">
                        {brandName}와 함께 효율적인 마케팅을 시작하세요
                    </p>
                </div>
                <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
                <div className="absolute -bottom-24 -left-12 h-72 w-72 rounded-full bg-white/5" />
            </div>

            {/* 우측 로그인 폼 */}
            <div className="flex items-center justify-center bg-background px-4 py-12">
                <div className="w-full max-w-sm">
                    <div className="mb-8 lg:hidden">
                        <span className="text-[17px] font-bold text-heading">{brandName}</span>
                    </div>
                    <h1 className="text-[24px] font-bold text-heading">다시 만나 반가워요</h1>
                    <p className="mt-2 text-[14px] text-foreground-secondary">이메일과 비밀번호로 로그인하세요</p>

                    <form onSubmit={onSubmit} className="mt-8">
                        <div className="mb-5">
                            <label className="mb-2 block text-[13px] font-medium text-heading">이메일</label>
                            <input type="email" required value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[15px] text-heading outline-none focus:border-primary" />
                        </div>
                        <div className="mb-6">
                            <label className="mb-2 block text-[13px] font-medium text-heading">비밀번호</label>
                            <input type="password" required value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[15px] text-heading outline-none focus:border-primary" />
                        </div>
                        {error && <div className="mb-5 rounded-lg bg-error/10 px-4 py-3 text-[13px] text-error">{error}</div>}
                        <button type="submit" disabled={loading}
                            className="w-full rounded-lg bg-primary py-3 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {loading ? "로그인 중..." : "로그인"}
                        </button>
                        <p className="mt-5 text-center text-[13px] text-foreground-secondary">
                            계정이 없으신가요? <Link href="/signup" className="font-medium text-primary hover:underline">회원가입</Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
