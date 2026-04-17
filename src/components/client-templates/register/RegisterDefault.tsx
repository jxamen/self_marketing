"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { RegisterFormProps } from "./register-shared";

export function RegisterDefault({ form, error, loading, brandName, logoUrl, onChange, onSubmit }: RegisterFormProps) {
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
                                </svg>
                            )}
                            <span className="text-[17px] font-bold text-heading">{brandName}</span>
                        </div>
                        <h1 className="text-[28px] font-bold text-heading">회원가입</h1>
                        <p className="mt-2 text-[14px] text-foreground-secondary">광고주 계정을 생성합니다</p>
                    </div>

                    <form onSubmit={onSubmit}>
                        <Field label="이메일 주소 *" type="email" value={form.email} onChange={(v) => onChange("email", v)} autoComplete="email" />
                        <Field label="이름 *" type="text" value={form.name} onChange={(v) => onChange("name", v)} placeholder="홍길동" />
                        <Field label="연락처" type="text" value={form.phone} onChange={(v) => onChange("phone", v)} placeholder="010-0000-0000" required={false} />
                        <Field label="비밀번호 *" type="password" value={form.password} onChange={(v) => onChange("password", v)} autoComplete="new-password" hint="(8자 이상)" />
                        <Field label="비밀번호 확인 *" type="password" value={form.passwordConfirm} onChange={(v) => onChange("passwordConfirm", v)} autoComplete="new-password" />

                        {error && <div className="mb-6 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{error}</div>}

                        <div className="flex items-center justify-between">
                            <Link href="/login" className="text-[14px] text-foreground-secondary hover:text-primary">이미 계정이 있나요?</Link>
                            <button type="submit" disabled={loading}
                                className="rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {loading ? "가입 중..." : "회원가입"}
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

function Field({
    label, type, value, onChange, autoComplete, placeholder, hint, required = true,
}: {
    label: string; type: string; value: string; onChange: (v: string) => void;
    autoComplete?: string; placeholder?: string; hint?: string; required?: boolean;
}) {
    return (
        <div className="mb-5">
            <label className="mb-2 block text-[14px] font-medium text-heading">
                {label} {hint && <span className="font-normal text-muted">{hint}</span>}
            </label>
            <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
                autoComplete={autoComplete} placeholder={placeholder} minLength={type === "password" ? 8 : undefined}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none focus:border-primary" />
        </div>
    );
}
