"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { RegisterFormProps } from "./register-shared";

export function RegisterStepped({ form, error, loading, brandName, logoUrl, onChange, onSubmit }: RegisterFormProps) {
    const steps = [
        { label: "계정 정보", done: !!(form.email && form.name) },
        { label: "연락처", done: !!form.phone },
        { label: "비밀번호", done: !!(form.password && form.passwordConfirm) },
    ];

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <div className="flex flex-1 items-center justify-center px-4 py-12">
                <div className="w-full max-w-lg">
                    <div className="mb-6 flex items-center gap-2">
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

                    {/* 스텝 인디케이터 */}
                    <div className="mb-8 flex items-center gap-2">
                        {steps.map((s, i) => (
                            <div key={i} className="flex flex-1 items-center gap-2">
                                <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors ${
                                    s.done ? "bg-primary text-primary-foreground" : "bg-background-secondary text-muted"
                                }`}>
                                    {s.done ? "✓" : i + 1}
                                </div>
                                <div className="flex-1">
                                    <p className={`text-[12px] font-medium ${s.done ? "text-primary" : "text-foreground-secondary"}`}>{s.label}</p>
                                </div>
                                {i < steps.length - 1 && <div className={`h-0.5 flex-1 ${s.done ? "bg-primary/40" : "bg-border"}`} />}
                            </div>
                        ))}
                    </div>

                    <h1 className="text-[26px] font-bold text-heading">계정을 만들어볼까요?</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">단계별로 정보를 입력해주세요</p>

                    <form onSubmit={onSubmit} className="mt-8">
                        <fieldset className="mb-6 rounded-xl border border-border p-5">
                            <legend className="px-2 text-[12px] font-semibold uppercase tracking-wide text-primary">1. 계정 정보</legend>
                            <div className="space-y-3">
                                <SteppedField label="이메일" type="email" value={form.email} onChange={(v) => onChange("email", v)} />
                                <SteppedField label="이름" type="text" value={form.name} onChange={(v) => onChange("name", v)} />
                            </div>
                        </fieldset>

                        <fieldset className="mb-6 rounded-xl border border-border p-5">
                            <legend className="px-2 text-[12px] font-semibold uppercase tracking-wide text-primary">2. 연락처</legend>
                            <SteppedField label="연락처" type="text" value={form.phone} onChange={(v) => onChange("phone", v)} required={false} placeholder="010-0000-0000" />
                        </fieldset>

                        <fieldset className="mb-6 rounded-xl border border-border p-5">
                            <legend className="px-2 text-[12px] font-semibold uppercase tracking-wide text-primary">3. 비밀번호</legend>
                            <div className="space-y-3">
                                <SteppedField label="비밀번호 (8자 이상)" type="password" value={form.password} onChange={(v) => onChange("password", v)} />
                                <SteppedField label="비밀번호 확인" type="password" value={form.passwordConfirm} onChange={(v) => onChange("passwordConfirm", v)} />
                            </div>
                        </fieldset>

                        {error && <div className="mb-5 rounded-lg bg-error/10 px-4 py-3 text-[13px] text-error">{error}</div>}

                        <div className="flex items-center justify-between">
                            <Link href="/login" className="text-[14px] text-foreground-secondary hover:text-primary">이미 계정이 있나요?</Link>
                            <button type="submit" disabled={loading}
                                className="rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {loading ? "가입 중..." : "가입 완료"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function SteppedField({
    label, type, value, onChange, required = true, placeholder,
}: {
    label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-[13px] font-medium text-heading">{label}</label>
            <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                minLength={type === "password" ? 8 : undefined}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-[14px] text-heading outline-none focus:border-primary" />
        </div>
    );
}
