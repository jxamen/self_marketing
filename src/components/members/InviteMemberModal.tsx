"use client";

import { useState, useEffect, useRef } from "react";
import { apiFetch } from "@/lib/utils/api-client";

const ROLE_OPTIONS = [
    { value: "ds_admin", label: "총판 관리자" },
    { value: "client", label: "클라이언트" },
    { value: "media_user", label: "매체 사용자" },
];

const NEEDS_DISTRIBUTOR = ["ds_admin", "client"];
const NEEDS_MEDIA = ["media_user"];

type Props = {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
};

export function InviteMemberModal({ open, onClose, onCreated }: Props) {
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [form, setForm] = useState({
        email: "",
        name: "",
        role: "ds_admin",
        distributorId: "",
        mediaId: "",
    });
    const emailRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setForm({ email: "", name: "", role: "ds_admin", distributorId: "", mediaId: "" });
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
            const payload: Record<string, unknown> = {
                email: form.email,
                name: form.name,
                role: form.role,
            };

            if (NEEDS_DISTRIBUTOR.includes(form.role) && form.distributorId) {
                payload.distributorId = Number(form.distributorId);
            }
            if (NEEDS_MEDIA.includes(form.role) && form.mediaId) {
                payload.mediaId = Number(form.mediaId);
            }

            const res = await apiFetch("/api/v1/hq/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const json = await res.json() as { error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "회원 생성에 실패했습니다");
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
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">회원 초대</h2>
                        <p className="mt-0.5 text-[14px] text-muted">비밀번호 설정 링크가 이메일로 발송됩니다</p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* 폼 */}
                <form onSubmit={handleSubmit} className="p-6">
                    {errorMsg && (
                        <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>
                    )}

                    <div className="mb-4">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">이메일 *</label>
                        <input ref={emailRef} type="email" required value={form.email} onChange={(e) => handleChange("email", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                            placeholder="user@example.com" />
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

                    {NEEDS_DISTRIBUTOR.includes(form.role) && (
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">총판 ID *</label>
                            <input type="number" required value={form.distributorId} onChange={(e) => handleChange("distributorId", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="총판 ID를 입력하세요" min="1" />
                        </div>
                    )}

                    {NEEDS_MEDIA.includes(form.role) && (
                        <div className="mb-4">
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">매체 ID *</label>
                            <input type="number" required value={form.mediaId} onChange={(e) => handleChange("mediaId", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="매체 ID를 입력하세요" min="1" />
                        </div>
                    )}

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
