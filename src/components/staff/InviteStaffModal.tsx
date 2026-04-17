"use client";

import { useState, useEffect, useRef } from "react";

const ROLE_OPTIONS = [
    { value: "hq_admin", label: "본사 관리자" },
    { value: "hq_ops", label: "본사 운영자" },
    { value: "finance_ops", label: "재무 담당자" },
    { value: "rv_ops", label: "리뷰어 매니저" },
];

type Props = {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
};

export function InviteStaffModal({ open, onClose, onCreated }: Props) {
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [form, setForm] = useState({
        email: "",
        name: "",
        role: "hq_ops",
    });
    const emailRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setForm({ email: "", name: "", role: "hq_ops" });
            setErrorMsg("");
            setSaving(false);
            setTimeout(() => emailRef.current?.focus(), 100);
        }
    }, [open]);

    if (!open) return null;

    const handleChange = (field: string, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrorMsg("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrorMsg("");

        try {
            const res = await fetch("/api/v1/hq/staff", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const json = await res.json() as { error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "직원 생성에 실패했습니다");
                return;
            }

            onCreated();
            onClose();
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">직원 초대</h2>
                        <p className="mt-0.5 text-[14px] text-muted">비밀번호 설정 링크가 이메일로 발송됩니다</p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    {errorMsg && (
                        <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>
                    )}

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">이메일 *</label>
                        <input ref={emailRef} type="email" required value={form.email} onChange={(e) => handleChange("email", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                            placeholder="staff@example.com" />
                    </div>

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">이름 *</label>
                        <input type="text" required value={form.name} onChange={(e) => handleChange("name", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                            placeholder="홍길동" />
                    </div>

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">역할 *</label>
                        <select value={form.role} onChange={(e) => handleChange("role", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                            {ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                        <button type="button" onClick={onClose}
                            className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                            취소
                        </button>
                        <button type="submit" disabled={saving}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {saving ? "생성 중..." : "초대하기"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
