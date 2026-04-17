"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Profile = {
    id: number;
    name: string;
    domain: string | null;
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    businessNumber: string | null;
    bankName: string | null;
    bankAccount: string | null;
    bankHolder: string | null;
    businessLicenseKey: string | null;
    themeJson: string | null;
    createdAt: string;
};

const BANK_LIST = [
    "KB국민은행", "신한은행", "우리은행", "하나은행", "SC제일은행",
    "한국씨티은행", "농협은행", "수협은행", "기업은행", "KDB산업은행",
    "카카오뱅크", "케이뱅크", "토스뱅크", "새마을금고", "신협",
    "우체국", "경남은행", "광주은행", "대구은행", "부산은행",
    "전북은행", "제주은행",
];

export default function DistributorProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // 기본 정보
    const [contactName, setContactName] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [contactPhone, setContactPhone] = useState("");
    const [businessNumber, setBusinessNumber] = useState("");

    // 은행 계좌
    const [bankName, setBankName] = useState("");
    const [bankAccount, setBankAccount] = useState("");
    const [bankHolder, setBankHolder] = useState("");

    // 사업자등록증
    const [bizLicenseKey, setBizLicenseKey] = useState("");
    const [bizUploading, setBizUploading] = useState(false);
    const bizFileRef = useRef<HTMLInputElement>(null);

    const fetchProfile = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch("/api/v1/distributor/profile");
            const json = await res.json() as { data?: Profile };
            if (json.data) {
                const p = json.data;
                setProfile(p);
                setContactName(p.contactName ?? "");
                setContactEmail(p.contactEmail ?? "");
                setContactPhone(p.contactPhone ?? "");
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

    const handleUpload = async (
        file: File,
        type: "business_license",
        setUploading: (v: boolean) => void,
        onSuccess: (key: string) => void,
    ) => {
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("type", type);
            const res = await apiFetch("/api/v1/distributor/profile/upload", { method: "POST", body: fd });
            const json = await res.json() as { data?: { key: string }; error?: { message: string } };
            if (!res.ok) { alert(json.error?.message ?? "업로드 실패"); return; }
            if (json.data) onSuccess(json.data.key);
        } catch { alert("네트워크 오류"); }
        finally { setUploading(false); }
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            // 브랜드/테마 관련은 디자인 관리 페이지에서 편집 — themeJson 은 전송하지 않음
            const res = await apiFetch("/api/v1/distributor/profile", {
                method: "PATCH",
                body: JSON.stringify({
                    contactName: contactName || null,
                    contactEmail: contactEmail || null,
                    contactPhone: contactPhone || null,
                    businessNumber: businessNumber || null,
                    bankName: bankName || null,
                    bankAccount: bankAccount || null,
                    bankHolder: bankHolder || null,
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

    const fileUrl = (key: string) => `/api/v1/distributor/profile/upload?key=${encodeURIComponent(key)}`;

    if (loading) {
        return (
            <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">내 정보</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">총판 정보를 확인하고 수정합니다</p>
            </div>

            {message && (
                <div className={`mb-4 rounded-lg px-4 py-3 text-[14px] ${message.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}>
                    {message.text}
                </div>
            )}

            <div className="space-y-5">
                {/* ─── 기본 정보 ─── */}
                <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                    <h2 className="mb-4 text-[16px] font-medium text-heading">기본 정보</h2>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">총판명</label>
                            <p className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] text-foreground">{profile?.name ?? "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">도메인</label>
                            <p className="rounded-lg border border-border bg-background-secondary px-3 py-2.5 text-[14px] text-foreground">{profile?.domain ?? "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">담당자명</label>
                            <input type="text" value={contactName} onChange={(e) => setContactName(e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">담당자 이메일</label>
                            <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">연락처</label>
                            <input type="text" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="010-0000-0000"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">사업자등록번호</label>
                            <input type="text" value={businessNumber} onChange={(e) => setBusinessNumber(e.target.value)} placeholder="000-00-00000"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                    </div>
                </div>

                {/* ─── 은행 계좌 ─── */}
                <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                    <h2 className="mb-4 text-[16px] font-medium text-heading">은행 계좌</h2>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">은행명</label>
                            <select value={bankName} onChange={(e) => setBankName(e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                                <option value="">선택</option>
                                {BANK_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">계좌번호</label>
                            <input type="text" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="계좌번호 입력"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">예금주</label>
                            <input type="text" value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} placeholder="예금주명"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                    </div>
                </div>

                {/* ─── 사업자등록증 ─── */}
                <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                    <h2 className="mb-4 text-[16px] font-medium text-heading">사업자등록증</h2>
                    <div className="flex items-start gap-4">
                        {bizLicenseKey ? (
                            <div className="flex items-center gap-3">
                                <a href={fileUrl(bizLicenseKey)} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[14px] text-primary hover:bg-primary/5">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                                    등록증 보기
                                </a>
                                <button onClick={() => bizFileRef.current?.click()} disabled={bizUploading}
                                    className="rounded-lg border border-border px-3 py-2 text-[14px] text-foreground-secondary hover:bg-background-secondary disabled:opacity-40">
                                    {bizUploading ? "업로드 중..." : "변경"}
                                </button>
                            </div>
                        ) : (
                            <button onClick={() => bizFileRef.current?.click()} disabled={bizUploading}
                                className="rounded-lg border border-dashed border-border px-4 py-3 text-[14px] text-muted hover:border-primary hover:text-primary">
                                {bizUploading ? "업로드 중..." : "파일 업로드 (이미지/PDF, 5MB 이하)"}
                            </button>
                        )}
                        <input ref={bizFileRef} type="file" accept="image/*,.pdf" className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUpload(f, "business_license", setBizUploading, setBizLicenseKey);
                                e.target.value = "";
                            }} />
                    </div>
                </div>

            </div>

            {/* 하단 저장 */}
            <div className="mt-5 flex justify-end">
                <button onClick={handleSave} disabled={saving}
                    className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "저장"}
                </button>
            </div>
        </div>
    );
}
