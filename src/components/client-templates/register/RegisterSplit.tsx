"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import type { RegisterFormProps } from "./register-shared";

export function RegisterSplit({ form, error, loading, brandName, logoUrl, onChange, onSubmit }: RegisterFormProps) {
    return (
        <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
            {/* 좌측 배너 */}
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
                    <h2 className="text-[34px] font-bold leading-tight tracking-tight">
                        지금 시작해보세요
                    </h2>
                    <p className="mt-4 text-[15px] opacity-90">
                        가입 후 바로 리워드 마케팅을 이용할 수 있습니다
                    </p>
                    <ul className="mt-8 space-y-3 text-[14px]">
                        {["무료 가입, 최소 충전 제한 없음", "투명한 진행 현황 실시간 확인", "세금계산서 발행 및 환불 지원"].map((t) => (
                            <li key={t} className="flex items-center gap-2">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">✓</span>
                                {t}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
                <div className="absolute -bottom-24 -left-12 h-72 w-72 rounded-full bg-white/5" />
            </div>

            {/* 우측 폼 */}
            <div className="flex items-center justify-center bg-background px-4 py-12">
                <div className="w-full max-w-sm">
                    <div className="mb-8 lg:hidden">
                        <span className="text-[17px] font-bold text-heading">{brandName}</span>
                    </div>
                    <h1 className="text-[24px] font-bold text-heading">계정 만들기</h1>
                    <p className="mt-2 text-[14px] text-foreground-secondary">정보를 입력하고 가입을 완료하세요</p>

                    <form onSubmit={onSubmit} className="mt-8">
                        <CompactField label="이메일" type="email" value={form.email} onChange={(v) => onChange("email", v)} />
                        <CompactField label="이름" type="text" value={form.name} onChange={(v) => onChange("name", v)} />
                        <CompactField label="연락처" type="text" value={form.phone} onChange={(v) => onChange("phone", v)} required={false} placeholder="010-0000-0000" />
                        <CompactField label="비밀번호 (8자 이상)" type="password" value={form.password} onChange={(v) => onChange("password", v)} />
                        <CompactField label="비밀번호 확인" type="password" value={form.passwordConfirm} onChange={(v) => onChange("passwordConfirm", v)} />

                        {error && <div className="mb-5 rounded-lg bg-error/10 px-4 py-3 text-[13px] text-error">{error}</div>}

                        <button type="submit" disabled={loading}
                            className="w-full rounded-lg bg-primary py-3 text-[15px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {loading ? "가입 중..." : "회원가입"}
                        </button>
                        <p className="mt-5 text-center text-[13px] text-foreground-secondary">
                            이미 계정이 있나요? <Link href="/login" className="font-medium text-primary hover:underline">로그인</Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}

function CompactField({
    label, type, value, onChange, required = true, placeholder,
}: {
    label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string;
}) {
    return (
        <div className="mb-4">
            <label className="mb-1.5 block text-[13px] font-medium text-heading">{label}</label>
            <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                minLength={type === "password" ? 8 : undefined}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-[15px] text-heading outline-none focus:border-primary" />
        </div>
    );
}
