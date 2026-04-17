"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";

export function LoginDefault({ email, password, error, loading, brandName, logoUrl, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    return (
        <div className="flex min-h-screen flex-col bg-background">
            <div className="flex flex-1 items-center justify-center px-4">
                <div className="w-full max-w-md">
                    <div className="mb-10">
                        <div className="mb-8 flex items-center gap-2">
                            {logoUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={logoUrl} alt="" className="h-8 w-8 object-contain" />
                            ) : (
                                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                                    <rect width="28" height="28" rx="8" className="fill-primary" />
                                    <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                                    <circle cx="14" cy="14" r="2" fill="white" />
                                </svg>
                            )}
                            <span className="text-[17px] font-bold text-heading">{brandName}</span>
                        </div>
                        <h1 className="text-[28px] font-bold text-heading">로그인</h1>
                        <p className="mt-2 text-[14px] text-foreground-secondary">{brandName}에 로그인합니다</p>
                    </div>

                    <form onSubmit={onSubmit}>
                        <div className="mb-6">
                            <label className="mb-2 block text-[14px] font-medium text-heading">이메일 주소</label>
                            <input type="email" required value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary" />
                        </div>
                        <div className="mb-8">
                            <label className="mb-2 block text-[14px] font-medium text-heading">비밀번호</label>
                            <input type="password" required value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary" />
                        </div>
                        {error && <div className="mb-6 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{error}</div>}
                        <div className="flex items-center justify-between">
                            <Link href="/signup" className="text-[14px] text-foreground-secondary transition-colors hover:text-primary">회원가입</Link>
                            <button type="submit" disabled={loading}
                                className="rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50">
                                {loading ? "로그인 중..." : "로그인"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            <footer className="border-t border-border px-8 py-6 text-[12px] text-muted">
                <div className="mx-auto max-w-md"><p>Copyright &copy; {new Date().getFullYear()} {brandName}. All Rights Reserved.</p></div>
            </footer>
        </div>
    );
}
