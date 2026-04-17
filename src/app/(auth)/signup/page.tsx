"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
    const router = useRouter();
    const [form, setForm] = useState({
        email: "",
        password: "",
        passwordConfirm: "",
        name: "",
        phone: "",
    });
    const [agreePrivacy, setAgreePrivacy] = useState(false);
    const [agreeMarketing, setAgreeMarketing] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function update(field: string, value: string) {
        setForm((prev) => ({ ...prev, [field]: value }));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        if (form.password !== form.passwordConfirm) {
            setError("비밀번호가 일치하지 않습니다");
            return;
        }

        if (!agreePrivacy) {
            setError("개인정보 수집 및 이용에 동의해주세요");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: form.email,
                    password: form.password,
                    name: form.name,
                }),
            });

            const json = await res.json() as { error?: { message: string } };

            if (!res.ok) {
                setError(json.error?.message ?? "회원가입에 실패했습니다");
                return;
            }

            router.push("/login?registered=true");
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    const fields = [
        { id: "email", label: "이메일 주소", type: "email", autoComplete: "email" },
        { id: "password", label: "비밀번호", type: "password", autoComplete: "new-password" },
        { id: "passwordConfirm", label: "비밀번호 확인", type: "password", autoComplete: "new-password" },
        { id: "name", label: "이름", type: "text", autoComplete: "name" },
        { id: "phone", label: "휴대폰 번호", type: "tel", autoComplete: "tel" },
    ];

    return (
        <div>
            {/* 로고 */}
            <div className="mb-10">
                <div className="flex items-center gap-2 mb-8">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-primary">
                        <rect width="28" height="28" rx="8" fill="currentColor" />
                        <path d="M8 10.5L14 7L20 10.5V17.5L14 21L8 17.5V10.5Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="14" cy="14" r="2" fill="white" />
                    </svg>
                    <span className="text-[17px] font-bold text-heading">셀프마케팅</span>
                </div>
                <h1 className="text-[28px] font-bold text-heading">회원가입</h1>
            </div>

            {/* 폼 */}
            <form onSubmit={handleSubmit}>
                {fields.map((field) => (
                    <div key={field.id} className="mb-6">
                        <label htmlFor={field.id} className="mb-2 block text-[14px] font-medium text-heading">
                            {field.label}
                        </label>
                        <input
                            id={field.id}
                            type={field.type}
                            required={field.id !== "phone"}
                            value={form[field.id as keyof typeof form]}
                            onChange={(e) => update(field.id, e.target.value)}
                            autoComplete={field.autoComplete}
                            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                        />
                    </div>
                ))}

                {/* 약관 동의 */}
                <div className="mb-8 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={agreePrivacy}
                            onChange={(e) => setAgreePrivacy(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-border text-primary accent-primary"
                        />
                        <span className="text-[14px] text-foreground">
                            [필수] 개인정보 수집 및 이용동의
                        </span>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={agreeMarketing}
                            onChange={(e) => setAgreeMarketing(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-border text-primary accent-primary"
                        />
                        <span className="text-[14px] text-foreground-secondary leading-relaxed">
                            [선택] 새로운 기능 출시 안내를 받아보세요. 언제든 취소할 수 있어요.<br />
                            <span className="text-muted">(광고·마케팅 수신 동의)</span>
                        </span>
                    </label>
                </div>

                {/* 에러 메시지 */}
                {error && (
                    <div className="mb-6 rounded-lg bg-error-light px-4 py-3 text-[14px] text-error">
                        {error}
                    </div>
                )}

                {/* 하단 — 링크 + 버튼 */}
                <div className="flex items-center justify-between">
                    <div className="text-[14px]">
                        <span className="text-foreground-secondary">이미 계정이 있으신가요? </span>
                        <Link href="/login" className="text-primary hover:text-primary-hover font-medium transition-colors">
                            로그인
                        </Link>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="rounded-lg bg-primary px-6 py-2.5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                    >
                        {loading ? "처리 중..." : "계정 만들기"}
                    </button>
                </div>
            </form>
        </div>
    );
}
