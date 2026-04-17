"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { InviteMemberModal } from "@/components/members/InviteMemberModal";
import { MemberDetailModal } from "@/components/members/MemberDetailModal";

const ROLE_LABELS: Record<string, string> = {
    ds_admin: "총판 관리자",
    client: "클라이언트",
    end_user: "최종 참여자",
    media_user: "매체 사용자",
    reviewer: "리뷰어",
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    active: { label: "활성", className: "bg-success/10 text-success" },
    pending_verification: { label: "인증 대기", className: "bg-warning/10 text-warning" },
    suspended: { label: "정지", className: "bg-error/10 text-error" },
    blocked: { label: "차단", className: "bg-muted/10 text-muted" },
};

type Member = {
    id: number;
    email: string;
    name: string;
    phone: string | null;
    role: string;
    status: string;
    businessLicenseKey: string | null;
    distributorId: number | null;
    mediaId: number | null;
    lastLoginAt: string | null;
    createdAt: string;
    balance: number | null;
};

type Pagination = {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
};

export default function MembersPage() {
    const [members, setMembers] = useState<Member[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ role: "", status: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [inviteModalOpen, setInviteModalOpen] = useState(false);
    const [detailMemberId, setDetailMemberId] = useState<number | null>(null);
    const [licenseViewId, setLicenseViewId] = useState<number | null>(null);

    const fetchMembers = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.role) params.set("role", filters.role);
            if (filters.status) params.set("status", filters.status);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/members?${params}`);
            const json = await res.json() as { data?: Member[]; pagination?: Pagination };
            if (json.data) {
                setMembers(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("회원 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchMembers(); }, [fetchMembers]);

    const handleSearch = () => {
        setFilters((prev) => ({ ...prev, search: searchInput }));
    };

    const handleToggleStatus = async (id: number, currentStatus: string) => {
        const newStatus = currentStatus === "active" ? "suspended" : "active";
        const msg = newStatus === "suspended" ? "이 회원을 정지하시겠습니까?" : "이 회원을 활성화하시겠습니까?";
        if (!confirm(msg)) return;
        await apiFetch(`/api/v1/hq/members/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus }),
        });
        fetchMembers(pagination.page);
    };

    const handleUploadLicense = async (memberId: number, file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        try {
            const res = await apiFetch(`/api/v1/hq/members/${memberId}/business-license`, {
                method: "POST",
                body: formData,
            });
            if (res.ok) {
                fetchMembers(pagination.page);
            } else {
                const json = await res.json() as { error?: { message: string } };
                alert(json.error?.message ?? "업로드에 실패했습니다");
            }
        } catch {
            alert("업로드 중 오류가 발생했습니다");
        }
    };

    const handleSendNotice = async (m: Member) => {
        if (!m.phone) {
            alert("연락처가 등록되지 않은 회원입니다");
            return;
        }
        if (!confirm(`${m.name}님에게 사업자 등록증 제출 안내를 발송하시겠습니까?`)) return;
        alert(`${m.phone}로 안내 문자 발송 예정 (SMS 연동 후 활성화)`);
    };

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
    };

    const formatNumber = (num: number) => num.toLocaleString("ko-KR");

    const handlePointClick = (m: Member, e: React.MouseEvent) => {
        e.stopPropagation();
        const clientType = m.role === "ds_admin" ? "distributor" : "client";
        window.open(`/wallet/${m.id}?clientType=${clientType}`, "_blank");
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">회원 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">전체 회원을 조회하고 관리합니다</p>
                </div>
                <button onClick={() => setInviteModalOpen(true)}
                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 회원 초대
                </button>
            </div>

            {/* 필터 바 */}
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.role} onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 역할</option>
                    {Object.entries(ROLE_LABELS).map(([code, label]) => (
                        <option key={code} value={code}>{label}</option>
                    ))}
                </select>
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="active">활성</option>
                    <option value="pending_verification">인증 대기</option>
                    <option value="suspended">정지</option>
                    <option value="blocked">차단</option>
                </select>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="이름 또는 이메일 검색..."
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={handleSearch}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {/* 테이블 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이름 / 연락처</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이메일</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">사업자</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">포인트</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">가입일/최종로그인</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">관리</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">상태</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</td></tr>
                            ) : members.length === 0 ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-[14px] text-muted">등록된 회원이 없습니다</td></tr>
                            ) : (
                                members.map((m) => {
                                    const statusInfo = STATUS_LABELS[m.status] ?? { label: m.status, className: "bg-muted/10 text-muted" };
                                    return (
                                        <tr key={m.id} className="cursor-pointer transition-colors hover:bg-background-secondary" onClick={() => setDetailMemberId(m.id)}>
                                            <td className="px-5 py-3 tabular-nums text-muted">{m.id}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-heading">{m.name}</div>
                                                <div className="text-[12px] text-muted">{m.phone ?? "-"}</div>
                                            </td>
                                            <td className="px-4 py-3 text-foreground">{m.email}</td>
                                            <td className="px-4 py-3 text-center">
                                                {(m.role === "client" || m.role === "ds_admin") ? (
                                                    m.businessLicenseKey ? (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setLicenseViewId(m.id); }}
                                                            className="rounded px-2 py-1 text-[14px] font-medium text-success hover:bg-success/5">
                                                            보기
                                                        </button>
                                                    ) : (
                                                        <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const input = document.getElementById(`license-upload-${m.id}`) as HTMLInputElement;
                                                                    input?.click();
                                                                }}
                                                                className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">
                                                                등록
                                                            </button>
                                                            <input
                                                                id={`license-upload-${m.id}`}
                                                                type="file"
                                                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                                                style={{ display: "none" }}
                                                                onChange={(e) => {
                                                                    const file = e.target.files?.[0];
                                                                    if (file) handleUploadLicense(m.id, file);
                                                                    e.target.value = "";
                                                                }}
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSendNotice(m)}
                                                                className="rounded px-2 py-1 text-[14px] text-warning hover:bg-warning/5">
                                                                안내
                                                            </button>
                                                        </div>
                                                    )
                                                ) : (
                                                    <span className="text-[12px] text-muted">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    onClick={(e) => handlePointClick(m, e)}
                                                    className="tabular-nums font-medium text-primary hover:underline"
                                                >
                                                    {m.balance != null ? `${formatNumber(m.balance)}P` : "0P"}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 text-center tabular-nums">
                                                <div className="text-foreground">{formatDate(m.createdAt)}</div>
                                                <div className="text-[12px] text-muted">{m.lastLoginAt ? formatDate(m.lastLoginAt) : "-"}</div>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    {(m.role === "client" || m.role === "ds_admin") && (
                                                        <a
                                                            href={m.role === "ds_admin" ? `/orders?distributorId=${m.distributorId}` : `/orders?clientId=${m.id}`}
                                                            target="_blank" rel="noreferrer"
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">주문</a>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3 text-center">
                                                <button onClick={(e) => { e.stopPropagation(); handleToggleStatus(m.id, m.status); }}
                                                    className={`rounded-full px-3 py-1 text-[14px] font-semibold transition-colors ${statusInfo.className.replace('/10', '/10')} hover:opacity-80`}>
                                                    {statusInfo.label}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">
                            전체 {pagination.total}개 중 {(pagination.page - 1) * pagination.per_page + 1}-{Math.min(pagination.page * pagination.per_page, pagination.total)}개
                        </p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchMembers(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const startPage = Math.max(1, pagination.page - 2);
                                const pageNum = startPage + i;
                                if (pageNum > pagination.total_pages) return null;
                                return (
                                    <button key={pageNum} onClick={() => fetchMembers(pageNum)}
                                        className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${pageNum === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchMembers(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            <InviteMemberModal
                open={inviteModalOpen}
                onClose={() => setInviteModalOpen(false)}
                onCreated={() => fetchMembers(1)}
            />

            <MemberDetailModal
                memberId={detailMemberId}
                onClose={() => setDetailMemberId(null)}
                onUpdated={() => fetchMembers(pagination.page)}
            />

            {/* 사업자 등록증 보기 모달 */}
            {licenseViewId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setLicenseViewId(null)} />
                    <div className="relative z-10 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-background shadow-xl">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-lg font-medium text-heading">사업자 등록증</h2>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const input = document.getElementById(`license-reupload-${licenseViewId}`) as HTMLInputElement;
                                        input?.click();
                                    }}
                                    className="rounded-lg border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary">
                                    재업로드
                                </button>
                                <input
                                    id={`license-reupload-${licenseViewId}`}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,application/pdf"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file && licenseViewId) {
                                            handleUploadLicense(licenseViewId, file);
                                            setLicenseViewId(null);
                                        }
                                        e.target.value = "";
                                    }}
                                />
                                <button onClick={() => setLicenseViewId(null)} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center justify-center p-6">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={`/api/v1/hq/members/${licenseViewId}/business-license`}
                                alt="사업자 등록증"
                                className="max-h-[70vh] max-w-full rounded-lg object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
