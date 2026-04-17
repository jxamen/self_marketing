"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

const ROLE_LABELS: Record<string, string> = {
    ds_admin: "총판 관리자",
    client: "클라이언트",
    end_user: "최종 참여자",
    media_user: "매체 사용자",
    reviewer: "리뷰어",
};

const ROLE_OPTIONS = [
    { value: "ds_admin", label: "총판 관리자" },
    { value: "client", label: "클라이언트" },
    { value: "media_user", label: "매체 사용자" },
];

const STATUS_OPTIONS = [
    { value: "active", label: "활성" },
    { value: "pending_verification", label: "인증 대기" },
    { value: "suspended", label: "정지" },
    { value: "blocked", label: "차단" },
];

const STATUS_COLORS: Record<string, string> = {
    active: "bg-success/10 text-success",
    pending_verification: "bg-warning/10 text-warning",
    suspended: "bg-error/10 text-error",
    blocked: "bg-muted/10 text-muted",
};

type Member = {
    id: number;
    email: string;
    name: string;
    role: string;
    status: string;
    distributorId: number | null;
    mediaId: number | null;
    emailVerifiedAt: string | null;
    lastLoginAt: string | null;
    createdAt: string;
    updatedAt: string;
};

export default function MemberDetailPage() {
    const params = useParams();
    const router = useRouter();
    const memberId = params.id as string;

    const [member, setMember] = useState<Member | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [form, setForm] = useState({ name: "", role: "", status: "" });

    useEffect(() => {
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/members/${memberId}`);
                const json = await res.json() as { data?: Member };
                if (json.data) {
                    setMember(json.data);
                    setForm({ name: json.data.name, role: json.data.role, status: json.data.status });
                }
            } catch (e) {
                console.error("회원 상세 로드 실패:", e);
            } finally {
                setLoading(false);
            }
        })();
    }, [memberId]);

    const handleSave = async () => {
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payload: Record<string, unknown> = {};
            if (form.name !== member?.name) payload.name = form.name;
            if (form.role !== member?.role) payload.role = form.role;
            if (form.status !== member?.status) payload.status = form.status;

            if (Object.keys(payload).length === 0) {
                setEditing(false);
                return;
            }

            const res = await apiFetch(`/api/v1/hq/members/${memberId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const json = await res.json() as { data?: Partial<Member>; error?: { message: string } };

            if (!res.ok) {
                setErrorMsg(json.error?.message ?? "수정에 실패했습니다");
                return;
            }

            setMember((prev) => prev ? { ...prev, ...json.data } : prev);
            setEditing(false);
            setSuccessMsg("회원 정보가 수정되었습니다");
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSaving(false);
        }
    };

    const handleSuspend = async () => {
        if (!confirm("이 회원을 정지하시겠습니까?")) return;
        const res = await apiFetch(`/api/v1/hq/members/${memberId}`, { method: "DELETE" });
        if (res.ok) {
            router.push("/members");
        }
    };

    const formatDateTime = (dateStr: string | null) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleString("ko-KR", {
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit",
        });
    };

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    if (!member) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center bg-background">
                <p className="text-[14px] text-muted">회원을 찾을 수 없습니다</p>
                <Link href="/members" className="mt-3 text-[14px] text-primary hover:underline">목록으로 돌아가기</Link>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5">
                <Link href="/members" className="text-[14px] text-primary hover:underline">&larr; 회원 목록</Link>
                <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl text-heading">{member.name}</h1>
                        <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_COLORS[member.status] ?? "bg-muted/10 text-muted"}`}>
                            {STATUS_OPTIONS.find((s) => s.value === member.status)?.label ?? member.status}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        {!editing ? (
                            <button onClick={() => setEditing(true)}
                                className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                수정
                            </button>
                        ) : (
                            <>
                                <button onClick={handleSave} disabled={saving}
                                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {saving ? "저장 중..." : "저장"}
                                </button>
                                <button onClick={() => { setEditing(false); setForm({ name: member.name, role: member.role, status: member.status }); }}
                                    className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                    취소
                                </button>
                            </>
                        )}
                        {member.status === "active" && !editing && (
                            <button onClick={handleSuspend}
                                className="rounded-lg border border-error/30 px-4 py-2.5 text-[14px] font-medium text-error hover:bg-error/5">
                                정지
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

            {/* 정보 카드 */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* 기본 정보 */}
                <div className="rounded-xl border border-border bg-background p-6">
                    <h2 className="mb-4 text-[15px] font-semibold text-heading">기본 정보</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">이름</label>
                            {editing ? (
                                <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                            ) : (
                                <p className="text-[14px] text-foreground">{member.name}</p>
                            )}
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">이메일</label>
                            <p className="text-[14px] text-foreground">{member.email}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">역할</label>
                            {editing ? (
                                <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                    {ROLE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <p className="text-[14px] text-foreground">{ROLE_LABELS[member.role] ?? member.role}</p>
                            )}
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">상태</label>
                            {editing ? (
                                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                    {STATUS_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <p className="text-[14px] text-foreground">
                                    {STATUS_OPTIONS.find((s) => s.value === member.status)?.label ?? member.status}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* 활동 정보 */}
                <div className="rounded-xl border border-border bg-background p-6">
                    <h2 className="mb-4 text-[15px] font-semibold text-heading">활동 정보</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">총판 ID</label>
                            <p className="text-[14px] text-foreground">{member.distributorId ?? "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">매체 ID</label>
                            <p className="text-[14px] text-foreground">{member.mediaId ?? "-"}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">이메일 인증일</label>
                            <p className="text-[14px] text-foreground">{formatDateTime(member.emailVerifiedAt)}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">마지막 로그인</label>
                            <p className="text-[14px] text-foreground">{formatDateTime(member.lastLoginAt)}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">가입일</label>
                            <p className="text-[14px] text-foreground">{formatDateTime(member.createdAt)}</p>
                        </div>
                        <div>
                            <label className="mb-1 block text-[14px] text-foreground-secondary">최종 수정일</label>
                            <p className="text-[14px] text-foreground">{formatDateTime(member.updatedAt)}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
