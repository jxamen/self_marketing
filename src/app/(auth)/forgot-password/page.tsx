"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            // TODO: API 연동
            await new Promise((r) => setTimeout(r, 1000));
            setSent(true);
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    if (sent) {
        return (
            <div className="text-center py-16">
                {/* 메일 아이콘 */}
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-background-secondary">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                        <rect x="4" y="8" width="28" height="20" rx="3" />
                        <path d="M4 11L18 21L32 11" />
                    </svg>
                </div>
                <h1 className="text-[24px] font-bold text-heading leading-relaxed">
                    임시 비밀번호를<br />발송했습니다.
                </h1>
                <p className="mt-4 text-[14px] text-foreground-secondary leading-relaxed">
                    <strong className="text-heading">{email}</strong>으로<br />
                    임시 비밀번호를 전송했습니다.<br />
                    메일을 확인해주세요.
                </p>
                <Link
                    href="/login"
                    className="mt-8 inline-block rounded-lg bg-primary px-8 py-2.5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                    로그인으로 돌아가기
                </Link>
            </div>
        );
    }

    return (
        <div className="py-16">
            {/* 자물쇠 아이콘 */}
            <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-background-secondary">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-foreground-secondary">
                    <rect x="9" y="18" width="22" height="16" rx="3" />
                    <path d="M13 18V13C13 9.13 16.13 6 20 6C23.87 6 27 9.13 27 13V18" />
                    <circle cx="20" cy="26" r="2" fill="currentColor" />
                    <path d="M20 28V30" />
                </svg>
            </div>

            {/* 제목 */}
            <h1 className="text-[28px] font-bold text-heading leading-snug">
                셀프마케팅 계정의<br />
                비밀번호를<br />
                재설정합니다.
            </h1>

            <p className="mt-4 text-[14px] text-foreground-secondary">
                임시 비밀번호를 받을 이메일 계정을 입력해주세요.
            </p>

            {/* 폼 */}
            <form onSubmit={handleSubmit} className="mt-6">
                <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="이메일 주소"
                    className="w-full rounded-lg border border-border bg-background px-4 py-3 text-[16px] text-heading outline-none transition-colors placeholder:text-muted focus:border-primary"
                />

                {error && (
                    <div className="mt-4 rounded-lg bg-error-light px-4 py-3 text-[14px] text-error">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading || !email}
                    className="mt-8 w-full rounded-lg bg-primary py-3 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-40"
                >
                    {loading ? "전송 중..." : "다음"}
                </button>

                <div className="mt-4 text-center">
                    <Link href="/login" className="text-[14px] text-foreground-secondary hover:text-primary transition-colors">
                        로그인으로 돌아가기
                    </Link>
                </div>
            </form>
        </div>
    );
}
