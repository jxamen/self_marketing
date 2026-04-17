"use client";

import { useState, useEffect } from "react";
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
    phone: string | null;
    role: string;
    status: string;
    distributorId: number | null;
    mediaId: number | null;
    emailVerifiedAt: string | null;
    lastLoginAt: string | null;
    createdAt: string;
    updatedAt: string;
};

type Balance = {
    available: number;
    totalCharged: number;
    totalUsed: number;
    totalRefunded: number;
};

type Props = {
    memberId: number | null;
    onClose: () => void;
    onUpdated: () => void;
};

export function MemberDetailModal({ memberId, onClose, onUpdated }: Props) {
    const [member, setMember] = useState<Member | null>(null);
    const [balance, setBalance] = useState<Balance | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [form, setForm] = useState({ name: "", phone: "", role: "", status: "" });

    useEffect(() => {
        if (!memberId) return;
        setLoading(true);
        setEditing(false);
        setErrorMsg("");
        setSuccessMsg("");

        const fetchData = async () => {
            try {
                const memberRes = await apiFetch(`/api/v1/hq/members/${memberId}`);
                const memberJson = await memberRes.json() as { data?: Member };
                if (memberJson.data) {
                    setMember(memberJson.data);
                    setForm({ name: memberJson.data.name, phone: memberJson.data.phone ?? "", role: memberJson.data.role, status: memberJson.data.status });

                    const clientType = memberJson.data.role === "ds_admin" ? "distributor" : "client";
                    const balanceRes = await apiFetch(`/api/v1/hq/client-balances/${memberId}?clientType=${clientType}`);
                    const balanceJson = await balanceRes.json() as { data?: Balance };
                    if (balanceJson.data) setBalance(balanceJson.data);
                }
            } catch (e) {
                console.error("회원 상세 로드 실패:", e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [memberId]);

    if (!memberId) return null;

    const handleSave = async () => {
        if (!member) return;
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const payload: Record<string, unknown> = {};
            if (form.name !== member.name) payload.name = form.name;
            if (form.phone !== (member.phone ?? "")) payload.phone = form.phone || null;
            if (form.role !== member.role) payload.role = form.role;
            if (form.status !== member.status) payload.status = form.status;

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
            onUpdated();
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
            onUpdated();
            onClose();
        }
    };

    const formatDateTime = (dateStr: string | null) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleString("ko-KR", {
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit",
        });
    };

    const formatNumber = (num: number) => num.toLocaleString("ko-KR");

    const handlePointClick = () => {
        if (!member) return;
        const clientType = member.role === "ds_admin" ? "distributor" : "client";
        window.open(`/wallet/${memberId}?clientType=${clientType}`, "_blank");
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-medium text-heading">회원 상세</h2>
                        {member && (
                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${STATUS_COLORS[member.status] ?? "bg-muted/10 text-muted"}`}>
                                {STATUS_OPTIONS.find((s) => s.value === member.status)?.label ?? member.status}
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* 본문 */}
                <div className="max-h-[calc(100vh-12rem)] overflow-y-auto px-6 py-5">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-muted">로딩 중...</p>
                        </div>
                    ) : !member ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-[14px] text-muted">회원을 찾을 수 없습니다</p>
                        </div>
                    ) : (
                        <>
                            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
                            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                            {/* 포인트 카드 */}
                            <button
                                type="button"
                                onClick={handlePointClick}
                                className="mb-5 flex w-full items-center justify-between rounded-xl border border-border bg-background-secondary px-5 py-4 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <div>
                                    <p className="text-[14px] text-foreground-secondary">보유 포인트</p>
                                    <p className="mt-1 text-xl font-semibold tabular-nums text-heading">
                                        {balance ? `${formatNumber(balance.available)}P` : "-"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-4 text-[14px] tabular-nums text-foreground-secondary">
                                    <div className="text-right">
                                        <p>총 충전</p>
                                        <p className="font-medium text-foreground">{balance ? formatNumber(balance.totalCharged) : "-"}</p>
                                    </div>
                                    <div className="text-right">
                                        <p>총 사용</p>
                                        <p className="font-medium text-foreground">{balance ? formatNumber(balance.totalUsed) : "-"}</p>
                                    </div>
                                    <div className="text-right">
                                        <p>환불</p>
                                        <p className="font-medium text-foreground">{balance ? formatNumber(balance.totalRefunded) : "-"}</p>
                                    </div>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted">
                                        <path d="M9 18l6-6-6-6" />
                                    </svg>
                                </div>
                            </button>

                            {/* 기본 정보 + 활동 정보 */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                {/* 기본 정보 */}
                                <div>
                                    <h3 className="mb-3 text-[14px] font-semibold text-heading">기본 정보</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">이름</label>
                                            {editing ? (
                                                <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                                            ) : (
                                                <p className="text-[14px] text-foreground">{member.name}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">이메일</label>
                                            <p className="text-[14px] text-foreground">{member.email}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">연락처</label>
                                            {editing ? (
                                                <input type="text" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary"
                                                    placeholder="010-0000-0000" />
                                            ) : (
                                                <p className="text-[14px] text-foreground">{member.phone ?? "-"}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">역할</label>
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
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">상태</label>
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
                                <div>
                                    <h3 className="mb-3 text-[14px] font-semibold text-heading">활동 정보</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">총판 ID</label>
                                            <p className="text-[14px] text-foreground">{member.distributorId ?? "-"}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">매체 ID</label>
                                            <p className="text-[14px] text-foreground">{member.mediaId ?? "-"}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">이메일 인증일</label>
                                            <p className="text-[14px] text-foreground">{formatDateTime(member.emailVerifiedAt)}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">마지막 로그인</label>
                                            <p className="text-[14px] text-foreground">{formatDateTime(member.lastLoginAt)}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">가입일</label>
                                            <p className="text-[14px] text-foreground">{formatDateTime(member.createdAt)}</p>
                                        </div>
                                        <div>
                                            <label className="mb-0.5 block text-[14px] text-foreground-secondary">최종 수정일</label>
                                            <p className="text-[14px] text-foreground">{formatDateTime(member.updatedAt)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* 하단 액션 */}
                {member && !loading && (
                    <div className="flex items-center justify-between border-t border-border px-6 py-4">
                        <div>
                            {member.status === "active" && !editing && (
                                <button onClick={handleSuspend}
                                    className="rounded-lg border border-error/30 px-3 py-2 text-[14px] font-medium text-error hover:bg-error/5">
                                    정지
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {editing ? (
                                <>
                                    <button onClick={() => { setEditing(false); setForm({ name: member.name, phone: member.phone ?? "", role: member.role, status: member.status }); }}
                                        className="rounded-lg border border-border px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                        취소
                                    </button>
                                    <button onClick={handleSave} disabled={saving}
                                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                        {saving ? "저장 중..." : "저장"}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button onClick={onClose}
                                        className="rounded-lg border border-border px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                        닫기
                                    </button>
                                    <button onClick={() => setEditing(true)}
                                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                        수정
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
