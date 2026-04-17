"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Distributor = {
    id: number;
    name: string;
    domain: string | null;
    status: string;
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    businessNumber: string | null;
    createdAt: string;
    updatedAt: string;
};

type Props = {
    distributorId: number | null;
    onClose: () => void;
    onUpdated: () => void;
};

const STATUS_COLORS: Record<string, string> = {
    active: "bg-success/10 text-success",
    suspended: "bg-error/10 text-error",
};

export function DistributorDetailModal({ distributorId, onClose, onUpdated }: Props) {
    const [dist, setDist] = useState<Distributor | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [form, setForm] = useState({
        name: "", domain: "", contactName: "",
        contactEmail: "", contactPhone: "", businessNumber: "", status: "",
    });

    useEffect(() => {
        if (!distributorId) return;
        setLoading(true);
        setEditing(false);
        setErrorMsg("");
        setSuccessMsg("");
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/distributors/${distributorId}`);
                const json = await res.json() as { data?: Distributor };
                if (json.data) {
                    setDist(json.data);
                    setForm({
                        name: json.data.name,
                        domain: json.data.domain ?? "",
                        contactName: json.data.contactName ?? "",
                        contactEmail: json.data.contactEmail ?? "",
                        contactPhone: json.data.contactPhone ?? "",
                        businessNumber: json.data.businessNumber ?? "",
                        status: json.data.status,
                    });
                }
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, [distributorId]);

    if (!distributorId) return null;

    const handleSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payload: Record<string, unknown> = {};
            if (form.name !== dist?.name) payload.name = form.name;
            if (form.domain !== (dist?.domain ?? "")) payload.domain = form.domain || null;
            if (form.contactName !== (dist?.contactName ?? "")) payload.contactName = form.contactName || null;
            if (form.contactEmail !== (dist?.contactEmail ?? "")) payload.contactEmail = form.contactEmail || null;
            if (form.contactPhone !== (dist?.contactPhone ?? "")) payload.contactPhone = form.contactPhone || null;
            if (form.businessNumber !== (dist?.businessNumber ?? "")) payload.businessNumber = form.businessNumber || null;
            if (form.status !== dist?.status) payload.status = form.status;

            if (Object.keys(payload).length === 0) { setEditing(false); return; }

            const res = await apiFetch(`/api/v1/hq/distributors/${distributorId}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            });
            const json = await res.json() as { data?: Distributor; error?: { message: string } };

            if (!res.ok) { setErrorMsg(json.error?.message ?? "수정에 실패했습니다"); return; }

            setDist((prev) => prev ? { ...prev, ...json.data } : prev);
            setEditing(false);
            setSuccessMsg("총판 정보가 수정되었습니다");
            setTimeout(() => setSuccessMsg(""), 3000);
            onUpdated();
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSaving(false);
        }
    };

    const formatDateTime = (d: string) => new Date(d).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

    const fields = [
        { label: "총판명", key: "name", type: "text" },
        { label: "도메인", key: "domain", type: "text" },
        { label: "상태", key: "status", type: "select" },
        { label: "담당자명", key: "contactName", type: "text" },
        { label: "담당자 이메일", key: "contactEmail", type: "email" },
        { label: "연락처", key: "contactPhone", type: "text" },
        { label: "사업자등록번호", key: "businessNumber", type: "text" },
    ] as const;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-medium text-heading">{dist?.name ?? "총판 상세"}</h2>
                        {dist && (
                            <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${STATUS_COLORS[dist.status] ?? "bg-muted/10 text-muted"}`}>
                                {dist.status === "active" ? "활성" : "정지"}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {!editing ? (
                            <button onClick={() => setEditing(true)}
                                className="rounded-lg border border-border px-3 py-1.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">수정</button>
                        ) : (
                            <>
                                <button onClick={handleSave} disabled={saving}
                                    className="rounded-lg bg-primary px-3 py-1.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {saving ? "저장 중..." : "저장"}
                                </button>
                                <button onClick={() => setEditing(false)}
                                    className="rounded-lg border border-border px-3 py-1.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">취소</button>
                            </>
                        )}
                        <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* 바디 */}
                <div className="max-h-[70vh] overflow-y-auto p-6">
                    {loading ? (
                        <p className="py-8 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : !dist ? (
                        <p className="py-8 text-center text-[14px] text-muted">총판을 찾을 수 없습니다</p>
                    ) : (
                        <>
                            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
                            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                            <div className="grid grid-cols-2 gap-4">
                                {fields.map(({ label, key, type }) => (
                                    <div key={key} className={key === "name" ? "col-span-2" : ""}>
                                        <label className="mb-1 block text-[14px] text-foreground-secondary">{label}</label>
                                        {editing ? (
                                            type === "select" ? (
                                                <select value={form[key]} onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                                    <option value="active">활성</option>
                                                    <option value="suspended">정지</option>
                                                </select>
                                            ) : (
                                                <input type={type} value={form[key]} onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                                            )
                                        ) : (
                                            <p className="text-[14px] text-foreground">
                                                {key === "status" ? (dist.status === "active" ? "활성" : "정지") :
                                                 (dist[key as keyof Distributor] ?? "-") as string}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">등록일</label>
                                    <p className="text-[14px] text-foreground">{formatDateTime(dist.createdAt)}</p>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[14px] text-foreground-secondary">최종 수정일</label>
                                    <p className="text-[14px] text-foreground">{formatDateTime(dist.updatedAt)}</p>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
