"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";
import { useTemplateColor } from "@/lib/templates/useClientTemplates";

export function LoginCardCentered({ email, password, error, loading, brandName, logoUrl, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    const color = useTemplateColor("login");
    const bg = color
        ? `linear-gradient(135deg, ${color}10, var(--color-background-secondary), ${color}20)`
        : undefined;
    return (
        <div
            className={`flex min-h-screen items-center justify-center px-4 py-12 ${color ? "" : "bg-gradient-to-br from-primary/5 via-background-secondary to-primary/10"}`}
            style={bg ? { background: bg } : undefined}
        >
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center">
                    {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoUrl} alt="" className="h-12 w-12 object-contain" />
                    ) : (
                        <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg ${color ? "" : "bg-primary shadow-primary/30"}`}
                            style={color ? { backgroundColor: color, boxShadow: `0 10px 15px -3px ${color}55` } : undefined}
                        >
                            <svg width="24" height="24" viewBox="0 0 20 20" fill="none"><path d="M4 7L10 3L16 7V13L10 17L4 13V7Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                        </div>
                    )}
                    <span className="mt-3 text-[18px] font-bold text-heading">{brandName}</span>
                </div>

                <div className="rounded-2xl border border-border bg-background p-8 shadow-xl shadow-primary/5">
                    <h1 className="text-center text-[22px] font-bold text-heading">로그인</h1>
                    <p className="mt-1 text-center text-[13px] text-foreground-secondary">계정에 접속하세요</p>

                    <form onSubmit={onSubmit} className="mt-6">
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[13px] font-medium text-heading">이메일</label>
                            <input type="email" required value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                                className="w-full rounded-lg border border-border bg-background-secondary px-4 py-2.5 text-[14px] text-heading outline-none focus:border-primary focus:bg-background" />
                        </div>
                        <div className="mb-5">
                            <label className="mb-1.5 block text-[13px] font-medium text-heading">비밀번호</label>
                            <input type="password" required value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                                className="w-full rounded-lg border border-border bg-background-secondary px-4 py-2.5 text-[14px] text-heading outline-none focus:border-primary focus:bg-background" />
                        </div>
                        {error && <div className="mb-4 rounded-lg bg-error/10 px-3 py-2.5 text-center text-[13px] text-error">{error}</div>}
                        <button type="submit" disabled={loading}
                            className={`w-full rounded-lg py-2.5 text-[14px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 ${color ? "" : "bg-primary hover:bg-primary-hover"}`}
                            style={color ? { backgroundColor: color, color: "#ffffff" } : undefined}>
                            {loading ? "로그인 중..." : "로그인"}
                        </button>
                    </form>
                </div>

                <p className="mt-5 text-center text-[13px] text-foreground-secondary">
                    아직 계정이 없으신가요? <Link href="/signup" className="font-semibold text-primary hover:underline">회원가입</Link>
                </p>
                <p className="mt-8 text-center text-[11px] text-muted">
                    &copy; {new Date().getFullYear()} {brandName}
                </p>
            </div>
        </div>
    );
}
