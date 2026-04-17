"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { RegisterFormProps } from "./register-shared";

export function RegisterMinimal({ form, error, loading, brandName, onChange, onSubmit }: RegisterFormProps) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
            <div className="w-full max-w-xs">
                <h1 className="text-center text-[32px] font-bold tracking-tight text-heading">{brandName}</h1>
                <p className="mt-2 text-center text-[13px] text-foreground-secondary">계정 만들기</p>

                <form onSubmit={onSubmit} className="mt-10 space-y-4">
                    <MinimalField type="email" placeholder="이메일" value={form.email} onChange={(v) => onChange("email", v)} />
                    <MinimalField type="text" placeholder="이름" value={form.name} onChange={(v) => onChange("name", v)} />
                    <MinimalField type="text" placeholder="연락처 (선택)" value={form.phone} onChange={(v) => onChange("phone", v)} required={false} />
                    <MinimalField type="password" placeholder="비밀번호 (8자 이상)" value={form.password} onChange={(v) => onChange("password", v)} />
                    <MinimalField type="password" placeholder="비밀번호 확인" value={form.passwordConfirm} onChange={(v) => onChange("passwordConfirm", v)} />

                    {error && <p className="text-center text-[13px] text-error">{error}</p>}

                    <button type="submit" disabled={loading}
                        className="w-full rounded-full bg-primary py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {loading ? "가입 중..." : "계정 만들기"}
                    </button>
                </form>

                <p className="mt-8 text-center text-[13px] text-foreground-secondary">
                    <Link href="/login" className="hover:text-primary">이미 계정이 있나요?</Link>
                </p>
            </div>
        </div>
    );
}

function MinimalField({
    type, placeholder, value, onChange, required = true,
}: {
    type: string; placeholder: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
    return (
        <input type={type} required={required} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
            minLength={type === "password" ? 8 : undefined}
            className="w-full border-0 border-b border-border bg-transparent px-0 py-2.5 text-[15px] text-heading outline-none placeholder:text-muted focus:border-primary" />
    );
}
