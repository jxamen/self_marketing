"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";

export function LoginDark({ email, password, error, loading, brandName, logoUrl, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center">
                    {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoUrl} alt="" className="h-12 w-12 object-contain" />
                    ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary">
                            <svg width="24" height="24" viewBox="0 0 20 20" fill="none"><path d="M4 7L10 3L16 7V13L10 17L4 13V7Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                        </div>
                    )}
                    <span className="mt-3 text-[18px] font-bold text-white">{brandName}</span>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
                    <h1 className="text-center text-[22px] font-bold text-white">로그인</h1>
                    <p className="mt-1 text-center text-[13px] text-slate-400">계정에 접속하세요</p>

                    <form onSubmit={onSubmit} className="mt-6">
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[13px] font-medium text-slate-300">이메일</label>
                            <input type="email" required value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-slate-500 focus:border-primary" />
                        </div>
                        <div className="mb-5">
                            <label className="mb-1.5 block text-[13px] font-medium text-slate-300">비밀번호</label>
                            <input type="password" required value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-slate-500 focus:border-primary" />
                        </div>
                        {error && <div className="mb-4 rounded-lg bg-error/20 px-3 py-2.5 text-center text-[13px] text-error">{error}</div>}
                        <button type="submit" disabled={loading}
                            className="w-full rounded-lg bg-primary py-2.5 text-[14px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {loading ? "로그인 중..." : "로그인"}
                        </button>
                    </form>
                </div>

                <p className="mt-5 text-center text-[13px] text-slate-400">
                    아직 계정이 없으신가요? <Link href="/signup" className="font-semibold text-primary hover:underline">회원가입</Link>
                </p>
            </div>
        </div>
    );
}
