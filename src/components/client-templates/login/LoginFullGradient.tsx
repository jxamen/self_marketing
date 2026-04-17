"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { LoginFormProps } from "./login-shared";
import { useTemplateColor } from "@/lib/templates/useClientTemplates";
import { shade } from "@/lib/templates/color-utils";

export function LoginFullGradient({ email, password, error, loading, brandName, logoUrl, onEmailChange, onPasswordChange, onSubmit }: LoginFormProps) {
    const color = useTemplateColor("login");
    const bg = color ? `linear-gradient(135deg, ${color}, ${shade(color, -15)}, ${color}cc)` : undefined;
    return (
        <div
            className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 text-primary-foreground ${color ? "" : "bg-gradient-to-br from-primary via-primary-hover to-primary/80"}`}
            style={bg ? { background: bg, color: "#ffffff" } : undefined}
        >
            {/* 장식 블롭 */}
            <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-48 -right-20 h-[28rem] w-[28rem] rounded-full bg-white/5 blur-3xl" />

            <div className="relative z-10 w-full max-w-sm">
                <div className="mb-10 flex flex-col items-center">
                    {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoUrl} alt="" className="h-14 w-14 object-contain" />
                    ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                            <svg width="28" height="28" viewBox="0 0 20 20" fill="none"><path d="M4 7L10 3L16 7V13L10 17L4 13V7Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                        </div>
                    )}
                    <h1 className="mt-4 text-[24px] font-bold">{brandName}</h1>
                    <p className="mt-1 text-[13px] opacity-80">계정에 로그인하세요</p>
                </div>

                <form onSubmit={onSubmit} className="space-y-3">
                    <input type="email" required placeholder="이메일" value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email"
                        className="w-full rounded-lg border border-white/30 bg-white/15 px-4 py-3 text-[14px] text-white placeholder-white/60 outline-none backdrop-blur focus:border-white/60" />
                    <input type="password" required placeholder="비밀번호" value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="current-password"
                        className="w-full rounded-lg border border-white/30 bg-white/15 px-4 py-3 text-[14px] text-white placeholder-white/60 outline-none backdrop-blur focus:border-white/60" />

                    {error && <div className="rounded-lg bg-black/20 px-3 py-2.5 text-center text-[13px] text-white">{error}</div>}

                    <button type="submit" disabled={loading}
                        className={`w-full rounded-lg bg-white py-3 text-[14px] font-semibold shadow-md hover:bg-white/90 disabled:opacity-50 ${color ? "" : "text-primary"}`}
                        style={color ? { color } : undefined}>
                        {loading ? "로그인 중..." : "로그인"}
                    </button>
                </form>

                <p className="mt-6 text-center text-[13px] opacity-90">
                    계정이 없으신가요? <Link href="/signup" className="font-semibold underline-offset-2 hover:underline">회원가입</Link>
                </p>
            </div>
        </div>
    );
}
