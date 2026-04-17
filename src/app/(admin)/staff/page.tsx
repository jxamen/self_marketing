"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { InviteStaffModal } from "@/components/staff/InviteStaffModal";
import { StaffPermissionsModal } from "@/components/staff/StaffPermissionsModal";

const ROLE_LABELS: Record<string, string> = {
    hq_admin: "본사 관리자",
    hq_ops: "본사 운영자",
    finance_ops: "재무 담당자",
    rv_ops: "리뷰어 매니저",
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    active: { label: "활성", className: "bg-success/10 text-success" },
    pending_verification: { label: "인증 대기", className: "bg-warning/10 text-warning" },
    suspended: { label: "정지", className: "bg-error/10 text-error" },
    blocked: { label: "차단", className: "bg-muted/10 text-muted" },
};

type Staff = {
    id: number;
    email: string;
    name: string;
    role: string;
    status: string;
    distributorId: number | null;
    mediaId: number | null;
    lastLoginAt: string | null;
    createdAt: string;
};

type Pagination = {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
};

export default function StaffPage() {
    const [staff, setStaff] = useState<Staff[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ role: "", status: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [inviteModalOpen, setInviteModalOpen] = useState(false);
    const [permStaffId, setPermStaffId] = useState<number | null>(null);

    const fetchStaff = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.role) params.set("role", filters.role);
            if (filters.status) params.set("status", filters.status);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/staff?${params}`);
            const json = await res.json() as { data?: Staff[]; pagination?: Pagination };
            if (json.data) {
                setStaff(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("직원 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchStaff(); }, [fetchStaff]);

    const handleSearch = () => {
        setFilters((prev) => ({ ...prev, search: searchInput }));
    };

    const handleSuspend = async (id: number) => {
        if (!confirm("이 직원을 정지하시겠습니까?")) return;
        await apiFetch(`/api/v1/hq/staff/${id}`, { method: "DELETE" });
        fetchStaff(pagination.page);
    };

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return "-";
        return new Date(dateStr).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            {/* 헤더 */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">직원 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">본사 직원을 조회하고 관리합니다</p>
                </div>
                <button onClick={() => setInviteModalOpen(true)}
                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 직원 초대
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
                    <option value="suspended">정지</option>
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
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이름</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이메일</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">역할</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">마지막 로그인</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">로딩 중...</td></tr>
                            ) : staff.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">등록된 직원이 없습니다</td></tr>
                            ) : (
                                staff.map((s) => {
                                    const statusInfo = STATUS_LABELS[s.status] ?? { label: s.status, className: "bg-muted/10 text-muted" };
                                    return (
                                        <tr key={s.id} className="transition-colors hover:bg-background-secondary">
                                            <td className="px-5 py-3 tabular-nums text-muted">{s.id}</td>
                                            <td className="px-4 py-3 font-medium text-heading">
                                                <Link href={`/staff/${s.id}`} className="hover:text-primary">{s.name}</Link>
                                            </td>
                                            <td className="px-4 py-3 text-foreground">{s.email}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="rounded-md bg-background-secondary px-2 py-1 text-[14px] font-medium text-foreground">
                                                    {ROLE_LABELS[s.role] ?? s.role}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${statusInfo.className}`}>
                                                    {statusInfo.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center tabular-nums text-foreground">{formatDate(s.lastLoginAt)}</td>
                                            <td className="px-5 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <Link href={`/staff/${s.id}`} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상세</Link>
                                                    <button onClick={() => setPermStaffId(s.id)} className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">권한</button>
                                                    {s.status === "active" && (
                                                        <button onClick={() => handleSuspend(s.id)} className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">정지</button>
                                                    )}
                                                </div>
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
                            <button disabled={pagination.page <= 1} onClick={() => fetchStaff(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const startPage = Math.max(1, pagination.page - 2);
                                const pageNum = startPage + i;
                                if (pageNum > pagination.total_pages) return null;
                                return (
                                    <button key={pageNum} onClick={() => fetchStaff(pageNum)}
                                        className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${pageNum === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchStaff(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>
            <InviteStaffModal
                open={inviteModalOpen}
                onClose={() => setInviteModalOpen(false)}
                onCreated={() => fetchStaff(1)}
            />
            <StaffPermissionsModal
                staffId={permStaffId}
                onClose={() => setPermStaffId(null)}
                onUpdated={() => fetchStaff(pagination.page)}
            />
        </div>
    );
}
