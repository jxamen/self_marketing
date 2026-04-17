"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { ProfileDefault } from "@/components/client-templates/profile-page/ProfileDefault";
import { ProfileTabbed } from "@/components/client-templates/profile-page/ProfileTabbed";
import { ProfileSidebar } from "@/components/client-templates/profile-page/ProfileSidebar";
import { ProfileMinimal } from "@/components/client-templates/profile-page/ProfileMinimal";
import { ProfileCardGrid } from "@/components/client-templates/profile-page/ProfileCardGrid";
import { ProfileTwoColumn } from "@/components/client-templates/profile-page/ProfileTwoColumn";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import type { ProfileData } from "@/components/client-templates/profile-page/profile-shared";

type Profile = ProfileData;

export default function ClientProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [businessNumber, setBusinessNumber] = useState("");
    const [bankName, setBankName] = useState("");
    const [bankAccount, setBankAccount] = useState("");
    const [bankHolder, setBankHolder] = useState("");
    const [bizLicenseKey, setBizLicenseKey] = useState("");
    const [bizUploading, setBizUploading] = useState(false);
    const bizFileRef = useRef<HTMLInputElement>(null);
    const templates = useClientTemplates();

    const fetchProfile = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch("/api/v1/client/profile");
            const json = await res.json() as { data?: Profile };
            if (json.data) {
                const p = json.data;
                setProfile(p);
                setName(p.name);
                setPhone(p.phone ?? "");
                setBusinessNumber(p.businessNumber ?? "");
                setBankName(p.bankName ?? "");
                setBankAccount(p.bankAccount ?? "");
                setBankHolder(p.bankHolder ?? "");
                setBizLicenseKey(p.businessLicenseKey ?? "");
            }
        } catch { /* skip */ }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const handleSave = async () => {
        if (!name.trim()) { setMessage({ type: "error", text: "이름을 입력해주세요" }); return; }
        setSaving(true);
        setMessage(null);
        try {
            const res = await apiFetch("/api/v1/client/profile", {
                method: "PATCH",
                body: JSON.stringify({
                    name: name.trim(),
                    phone: phone.trim() || null,
                    businessNumber: businessNumber.trim() || null,
                    bankName: bankName || null,
                    bankAccount: bankAccount.trim() || null,
                    bankHolder: bankHolder.trim() || null,
                    businessLicenseKey: bizLicenseKey || null,
                }),
            });
            const json = await res.json() as { error?: { message: string } };
            if (!res.ok) {
                setMessage({ type: "error", text: json.error?.message ?? "저장에 실패했습니다" });
                return;
            }
            setMessage({ type: "success", text: "저장되었습니다" });
            fetchProfile();
        } catch {
            setMessage({ type: "error", text: "네트워크 오류" });
        } finally { setSaving(false); }
    };

    const handleBizUpload = async (file: File) => {
        setBizUploading(true);
        try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await apiFetch("/api/v1/client/profile/upload", { method: "POST", body: fd });
            const json = await res.json() as { data?: { key: string }; error?: { message: string } };
            if (!res.ok) { alert(json.error?.message ?? "업로드 실패"); return; }
            if (json.data) setBizLicenseKey(json.data.key);
        } catch { alert("네트워크 오류"); }
        finally { setBizUploading(false); }
    };

    const fileUrl = (key: string) => `/api/v1/client/profile/upload?key=${encodeURIComponent(key)}`;

    const formatDate = (d: string) => {
        const dt = new Date(d);
        return `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, "0")}.${String(dt.getDate()).padStart(2, "0")}`;
    };

    if (loading) {
        return (
            <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    return (
        <TemplateColorScope slot="profile">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">내 정보</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">계정 정보를 확인하고 수정합니다</p>
            </div>

            {message && (
                <div className={`mb-4 rounded-lg px-4 py-3 text-[14px] ${message.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}>
                    {message.text}
                </div>
            )}

            {/* Variant 렌더 */}
            {(() => {
                const viewProps = {
                    profile,
                    name, setName,
                    phone, setPhone,
                    businessNumber, setBusinessNumber,
                    bankName, setBankName,
                    bankAccount, setBankAccount,
                    bankHolder, setBankHolder,
                    bizLicenseKey,
                    bizUploading,
                    bizFileRef,
                    onBizUploadClick: () => bizFileRef.current?.click(),
                    fileUrl,
                    formatDate,
                };
                if (templates.profile === "tabbed") return <ProfileTabbed {...viewProps} />;
                if (templates.profile === "sidebar") return <ProfileSidebar {...viewProps} />;
                if (templates.profile === "minimal") return <ProfileMinimal {...viewProps} />;
                if (templates.profile === "card-grid") return <ProfileCardGrid {...viewProps} />;
                if (templates.profile === "two-column") return <ProfileTwoColumn {...viewProps} />;
                return <ProfileDefault {...viewProps} />;
            })()}

            {/* 업로드용 숨김 input — variant 바깥에 유지 */}
            <input ref={bizFileRef} type="file" accept="image/*,.pdf" className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleBizUpload(f);
                    e.target.value = "";
                }} />

            {/* 하단 저장 */}
            <div className="mt-5 flex justify-end">
                <button onClick={handleSave} disabled={saving}
                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "저장"}
                </button>
            </div>
        </div>
        </TemplateColorScope>
    );
}
