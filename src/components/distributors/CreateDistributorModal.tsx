"use client";

import { useState, useEffect, useRef } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Props = {
    open: boolean;
    onClose: () => void;
    onCreated: (id: number) => void;
};

export function CreateDistributorModal({ open, onClose, onCreated }: Props) {
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [form, setForm] = useState({
        name: "",
        domain: "",
        adminEmail: "",
        adminName: "",
        contactName: "",
        contactEmail: "",
        contactPhone: "",
        businessNumber: "",
    });
    const nameRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setForm({ name: "", domain: "", adminEmail: "", adminName: "", contactName: "", contactEmail: "", contactPhone: "", businessNumber: "" });
            setErrorMsg("");
            setSaving(false);
            setTimeout(() => nameRef.current?.focus(), 100);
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
                name: form.name,
                adminEmail: form.adminEmail,
                adminName: form.adminName,
            };
            if (form.domain) payload.domain = form.domain;
            if (form.contactName) payload.contactName = form.contactName;
            if (form.contactEmail) payload.contactEmail = form.contactEmail;
            if (form.contactPhone) payload.contactPhone = form.contactPhone;
            if (form.businessNumber) payload.businessNumber = form.businessNumber;

            const res = await apiFetch("/api/v1/hq/distributors", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            const json = await res.json() as { data?: { id: number }; error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "총판 생성에 실패했습니다");
                return;
            }

            onCreated(json.data!.id);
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
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">총판 등록</h2>
                        <p className="mt-0.5 text-[14px] text-muted">총판 등록과 동시에 관리자 계정이 생성되고 초대 이메일이 발송됩니다</p>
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

                    {/* 총판 정보 */}
                    <p className="mb-3 text-[14px] font-medium text-foreground-secondary">총판 정보</p>
                    <div className="mb-5 grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">총판명 *</label>
                            <input ref={nameRef} type="text" required value={form.name} onChange={(e) => handleChange("name", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="총판 이름" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">도메인</label>
                            <input type="text" value={form.domain} onChange={(e) => handleChange("domain", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="example.com" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">사업자등록번호</label>
                            <input type="text" value={form.businessNumber} onChange={(e) => handleChange("businessNumber", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="123-45-67890" />
                        </div>
                    </div>

                    {/* 관리자 계정 */}
                    <p className="mb-3 text-[14px] font-medium text-foreground-secondary">관리자 계정</p>
                    <div className="mb-5 grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">관리자 이메일 *</label>
                            <input type="email" required value={form.adminEmail} onChange={(e) => handleChange("adminEmail", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="admin@distributor.com" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">관리자 이름 *</label>
                            <input type="text" required value={form.adminName} onChange={(e) => handleChange("adminName", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="총판 관리자" />
                        </div>
                    </div>

                    {/* 담당자 정보 */}
                    <p className="mb-3 text-[14px] font-medium text-foreground-secondary">담당자 정보 (선택)</p>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">담당자명</label>
                            <input type="text" value={form.contactName} onChange={(e) => handleChange("contactName", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="홍길동" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">담당자 이메일</label>
                            <input type="email" value={form.contactEmail} onChange={(e) => handleChange("contactEmail", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="contact@example.com" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] font-medium text-foreground">연락처</label>
                            <input type="text" value={form.contactPhone} onChange={(e) => handleChange("contactPhone", e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                                placeholder="010-1234-5678" />
                        </div>
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                        <button type="button" onClick={onClose}
                            className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                            취소
                        </button>
                        <button type="submit" disabled={saving}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {saving ? "생성 중..." : "등록하기"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
