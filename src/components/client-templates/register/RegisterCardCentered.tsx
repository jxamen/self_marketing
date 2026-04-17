"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { RegisterFormProps } from "./register-shared";

export function RegisterCardCentered({ form, error, loading, brandName, logoUrl, onChange, onSubmit }: RegisterFormProps) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background-secondary to-primary/10 px-4 py-12">
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center">
                    {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoUrl} alt="" className="h-12 w-12 object-contain" />
                    ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/30">
                            <svg width="24" height="24" viewBox="0 0 20 20" fill="none"><path d="M4 7L10 3L16 7V13L10 17L4 13V7Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                        </div>
                    )}
                    <span className="mt-3 text-[18px] font-bold text-heading">{brandName}</span>
                </div>

                <div className="rounded-2xl border border-border bg-background p-8 shadow-xl shadow-primary/5">
                    <h1 className="text-center text-[22px] font-bold text-heading">계정 만들기</h1>
                    <p className="mt-1 text-center text-[13px] text-foreground-secondary">필요한 정보를 입력해주세요</p>

                    <form onSubmit={onSubmit} className="mt-6 space-y-3.5">
                        <CardField label="이메일" type="email" value={form.email} onChange={(v) => onChange("email", v)} />
                        <CardField label="이름" type="text" value={form.name} onChange={(v) => onChange("name", v)} />
                        <CardField label="연락처" type="text" value={form.phone} onChange={(v) => onChange("phone", v)} required={false} placeholder="010-0000-0000" />
                        <CardField label="비밀번호 (8자 이상)" type="password" value={form.password} onChange={(v) => onChange("password", v)} />
                        <CardField label="비밀번호 확인" type="password" value={form.passwordConfirm} onChange={(v) => onChange("passwordConfirm", v)} />

                        {error && <div className="rounded-lg bg-error/10 px-3 py-2.5 text-center text-[13px] text-error">{error}</div>}

                        <button type="submit" disabled={loading}
                            className="w-full rounded-lg bg-primary py-2.5 text-[14px] font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {loading ? "가입 중..." : "회원가입"}
                        </button>
                    </form>
                </div>

                <p className="mt-5 text-center text-[13px] text-foreground-secondary">
                    이미 계정이 있나요? <Link href="/login" className="font-semibold text-primary hover:underline">로그인</Link>
                </p>
                <p className="mt-8 text-center text-[11px] text-muted">&copy; {new Date().getFullYear()} {brandName}</p>
            </div>
        </div>
    );
}

function CardField({
    label, type, value, onChange, required = true, placeholder,
}: {
    label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-[13px] font-medium text-heading">{label}</label>
            <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                minLength={type === "password" ? 8 : undefined}
                className="w-full rounded-lg border border-border bg-background-secondary px-4 py-2.5 text-[14px] text-heading outline-none focus:border-primary focus:bg-background" />
        </div>
    );
}
